import { addDays, daysBetween, dayOfWeek, fromMinutes, toMinutes } from "./time";

/**
 * Motor de disponibilidad. Función PURA (sin BD ni reloj) para poder probarla.
 *
 * Reglas:
 * - Horarios cada `slotMinutes`, desde la apertura hasta
 *   (cierre − lastSeatingBeforeCloseMinutes), con tope a las 23:30 para que
 *   una reservación nunca caiga en el día siguiente.
 * - Hoy: solo horarios con al menos `minAdvanceMinutes` de anticipación.
 * - Capacidad POR MESA (si hay mesas registradas): un horario está
 *   disponible si queda libre alguna mesa donde quepa el grupo durante
 *   `seatingMinutes`. Se usa la mesa más chica que sirva (ver pickTable).
 * - Capacidad por CUPO (si aún no hay mesas): la suma de personas que se
 *   traslapan con el horario más el grupo nuevo no puede pasar de `maxCovers`.
 */

export type Settings = {
  slotMinutes: number;
  seatingMinutes: number;
  maxCovers: number;
  maxPartySize: number;
  minAdvanceMinutes: number;
  maxDaysAhead: number;
  lastSeatingBeforeCloseMinutes: number;
};

export type DayHours = { dayOfWeek: number; isClosed: boolean; opensAt: string | null; closesAt: string | null };
export type Booking = { time: string; partySize: number; tableId?: number | null };
export type TableInfo = { id: number; seats: number; minSeats: number };

export type AvailabilityInput = {
  date: string; // YYYY-MM-DD
  partySize: number;
  hours: DayHours[];
  blockedReason: string | null | undefined; // undefined = no está bloqueado
  bookings: Booking[];
  settings: Settings;
  now: { date: string; minutes: number };
  /** Mesas ACTIVAS. Vacío o sin definir = se usa el cupo `maxCovers`. */
  tables?: TableInfo[];
};

export type Slot = { time: string; available: boolean };

export type AvailabilityResult =
  | { ok: true; slots: Slot[] }
  | { ok: false; reason: "party_size" | "past" | "too_far" | "closed" | "blocked"; message: string };

const LATEST_SEATING = 23 * 60 + 30;

export function computeAvailability(input: AvailabilityInput): AvailabilityResult {
  const { date, partySize, settings, now } = input;
  const tables = input.tables ?? [];
  const byTable = tables.length > 0;
  // Con mesas, el grupo más grande posible es la mesa más grande.
  const maxParty = byTable ? Math.min(settings.maxPartySize, Math.max(...tables.map((t) => t.seats))) : settings.maxPartySize;

  if (!Number.isInteger(partySize) || partySize < 1) {
    return { ok: false, reason: "party_size", message: "Indica cuántas personas asistirán." };
  }
  if (partySize > maxParty) {
    return {
      ok: false,
      reason: "party_size",
      message: `Para grupos de más de ${maxParty} personas, llámanos para preparar tu mesa.`,
    };
  }

  const diff = daysBetween(now.date, date);
  if (diff < 0) return { ok: false, reason: "past", message: "Esa fecha ya pasó." };
  if (diff > settings.maxDaysAhead) {
    return {
      ok: false,
      reason: "too_far",
      message: `Puedes reservar hasta el ${addDays(now.date, settings.maxDaysAhead)}.`,
    };
  }
  if (input.blockedReason !== undefined) {
    return {
      ok: false,
      reason: "blocked",
      message: input.blockedReason
        ? `Ese día no hay reservaciones en línea: ${input.blockedReason}.`
        : "Ese día no hay reservaciones en línea.",
    };
  }

  const day = input.hours.find((h) => h.dayOfWeek === dayOfWeek(date));
  if (!day || day.isClosed || !day.opensAt || !day.closesAt) {
    return { ok: false, reason: "closed", message: "Ese día estamos cerrados." };
  }

  const open = toMinutes(day.opensAt);
  let close = toMinutes(day.closesAt);
  if (close <= open) close += 24 * 60; // cierra después de medianoche
  const last = Math.min(close - settings.lastSeatingBeforeCloseMinutes, LATEST_SEATING);
  const earliestToday = diff === 0 ? now.minutes + settings.minAdvanceMinutes : -1;

  const slots: Slot[] = [];
  for (let t = open; t <= last; t += settings.slotMinutes) {
    if (t < earliestToday) continue;
    const available = byTable
      ? pickTable(t, partySize, input.bookings, tables, settings) !== null
      : coversAt(t, input.bookings, settings) + partySize <= settings.maxCovers;
    slots.push({ time: fromMinutes(t), available });
  }

  if (slots.length === 0) {
    return { ok: false, reason: "past", message: "Ya no hay horarios disponibles para hoy." };
  }
  return { ok: true, slots };
}

/** Personas sentadas que se traslapan con una llegada a la hora `t`. */
export function coversAt(t: number, bookings: Booking[], settings: Pick<Settings, "seatingMinutes">) {
  return bookings.reduce((sum, b) => {
    const start = toMinutes(b.time);
    return Math.abs(start - t) < settings.seatingMinutes ? sum + b.partySize : sum;
  }, 0);
}

/**
 * Mesa para un grupo que llega a la hora `t` (minutos), o null si no hay.
 *
 * 1. Las mesas ocupadas por reservaciones que se traslapan quedan fuera.
 * 2. Las reservaciones viejas sin mesa (de antes del sistema de mesas) se
 *    acomodan primero, de la más grande a la más chica, en la mesa libre más
 *    chica donde quepan, para no sobrevender.
 * 3. Al grupo nuevo le toca la mesa libre más chica con seats ≥ personas ≥ minSeats.
 *    (Así no se ocupa una mesa de 8 con una pareja si hay una de 2 libre.)
 */
export function pickTable(
  t: number,
  partySize: number,
  bookings: Booking[],
  tables: TableInfo[],
  settings: Pick<Settings, "seatingMinutes">,
): TableInfo | null {
  const ordered = [...tables].sort((a, b) => a.seats - b.seats || a.id - b.id);
  const ids = new Set(ordered.map((tb) => tb.id));
  const overlapping = bookings.filter((b) => Math.abs(toMinutes(b.time) - t) < settings.seatingMinutes);

  const taken = new Set<number>();
  for (const b of overlapping) if (b.tableId != null && ids.has(b.tableId)) taken.add(b.tableId);

  const unassigned = overlapping.filter((b) => b.tableId == null || !ids.has(b.tableId)).sort((a, b) => b.partySize - a.partySize);
  for (const b of unassigned) {
    const tb = ordered.find((x) => !taken.has(x.id) && x.seats >= b.partySize);
    if (tb) taken.add(tb.id);
  }

  return ordered.find((x) => !taken.has(x.id) && x.seats >= partySize && x.minSeats <= partySize) ?? null;
}
