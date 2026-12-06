import { addDays, daysBetween, dayOfWeek, fromMinutes, toMinutes } from "./time";

/**
 * Motor de disponibilidad. Función PURA (sin BD ni reloj) para poder probarla.
 *
 * Reglas:
 * - Horarios cada `slotMinutes`, desde la apertura hasta
 *   (cierre − lastSeatingBeforeCloseMinutes), con tope a las 23:30 para que
 *   una reservación nunca caiga en el día siguiente.
 * - Hoy: solo horarios con al menos `minAdvanceMinutes` de anticipación.
 * - Capacidad: la suma de personas de reservaciones activas que se traslapan
 *   con el horario (cada mesa dura `seatingMinutes`) más el grupo nuevo no
 *   puede pasar de `maxCovers`.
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
export type Booking = { time: string; partySize: number };

export type AvailabilityInput = {
  date: string; // YYYY-MM-DD
  partySize: number;
  hours: DayHours[];
  blockedReason: string | null | undefined; // undefined = no está bloqueado
  bookings: Booking[];
  settings: Settings;
  now: { date: string; minutes: number };
};

export type Slot = { time: string; available: boolean };

export type AvailabilityResult =
  | { ok: true; slots: Slot[] }
  | { ok: false; reason: "party_size" | "past" | "too_far" | "closed" | "blocked"; message: string };

const LATEST_SEATING = 23 * 60 + 30;

export function computeAvailability(input: AvailabilityInput): AvailabilityResult {
  const { date, partySize, settings, now } = input;

  if (!Number.isInteger(partySize) || partySize < 1) {
    return { ok: false, reason: "party_size", message: "Indica cuántas personas asistirán." };
  }
  if (partySize > settings.maxPartySize) {
    return {
      ok: false,
      reason: "party_size",
      message: `Para grupos de más de ${settings.maxPartySize} personas, llámanos para preparar tu mesa.`,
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
    slots.push({ time: fromMinutes(t), available: coversAt(t, input.bookings, settings) + partySize <= settings.maxCovers });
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
