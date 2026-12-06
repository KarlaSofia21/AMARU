import { describe, expect, it } from "vitest";
import { computeAvailability, coversAt, type AvailabilityInput } from "../availability";
import { isIsoDate, restaurantNow } from "../time";

const settings = {
  slotMinutes: 30,
  seatingMinutes: 120,
  maxCovers: 10,
  maxPartySize: 8,
  minAdvanceMinutes: 60,
  maxDaysAhead: 60,
  lastSeatingBeforeCloseMinutes: 90,
};

const hours = [
  { dayOfWeek: 0, isClosed: false, opensAt: "13:00", closesAt: "18:00" },
  { dayOfWeek: 1, isClosed: true, opensAt: null, closesAt: null },
  { dayOfWeek: 2, isClosed: false, opensAt: "17:00", closesAt: "00:00" },
  { dayOfWeek: 5, isClosed: false, opensAt: "17:00", closesAt: "02:00" },
];

// 2026-12-08 es martes, 2026-12-07 lunes, 2026-12-11 viernes, 2026-12-13 domingo
const base: AvailabilityInput = {
  date: "2026-12-08",
  partySize: 2,
  hours,
  blockedReason: undefined,
  bookings: [],
  settings,
  now: { date: "2026-12-06", minutes: 12 * 60 },
};

const times = (r: ReturnType<typeof computeAvailability>) => (r.ok ? r.slots.map((s) => s.time) : []);

describe("computeAvailability", () => {
  it("genera horarios de apertura hasta 90 min antes del cierre", () => {
    const r = computeAvailability(base);
    expect(times(r)[0]).toBe("17:00");
    expect(times(r).at(-1)).toBe("22:30"); // cierra 00:00
  });

  it("si cierra después de medianoche, la última llegada es 23:30", () => {
    expect(times(computeAvailability({ ...base, date: "2026-12-11" })).at(-1)).toBe("23:30");
  });

  it("domingo de 13:00 a 16:30", () => {
    const t = times(computeAvailability({ ...base, date: "2026-12-13" }));
    expect([t[0], t.at(-1)]).toEqual(["13:00", "16:30"]);
  });

  it("rechaza días cerrados, bloqueados, pasados y demasiado lejanos", () => {
    expect(computeAvailability({ ...base, date: "2026-12-07" })).toMatchObject({ ok: false, reason: "closed" });
    expect(computeAvailability({ ...base, blockedReason: "Evento privado" })).toMatchObject({ ok: false, reason: "blocked" });
    expect(computeAvailability({ ...base, date: "2026-12-01" })).toMatchObject({ ok: false, reason: "past" });
    expect(computeAvailability({ ...base, date: "2027-03-01" })).toMatchObject({ ok: false, reason: "too_far" });
  });

  it("rechaza grupos más grandes que el máximo", () => {
    expect(computeAvailability({ ...base, partySize: 9 })).toMatchObject({ ok: false, reason: "party_size" });
  });

  it("hoy solo ofrece horarios con 60 min de anticipación", () => {
    const r = computeAvailability({ ...base, date: "2026-12-08", now: { date: "2026-12-08", minutes: 19 * 60 + 10 } });
    expect(times(r)[0]).toBe("20:30");
  });

  it("marca como no disponible cuando se llena la capacidad", () => {
    const r = computeAvailability({ ...base, partySize: 4, bookings: [{ time: "20:00:00", partySize: 8 }] });
    const slot = (t: string) => (r.ok ? r.slots.find((s) => s.time === t)?.available : undefined);
    expect(slot("20:00")).toBe(false); // 8 + 4 > 10
    expect(slot("18:30")).toBe(false); // se traslapa (90 min < 120)
    expect(slot("18:00")).toBe(true); // 120 min de diferencia: ya no se traslapa
    expect(slot("22:00")).toBe(true);
  });
});

describe("coversAt", () => {
  it("suma solo las reservaciones que se traslapan", () => {
    const b = [
      { time: "19:00", partySize: 2 },
      { time: "20:30", partySize: 4 },
      { time: "22:00", partySize: 6 },
    ];
    expect(coversAt(20 * 60, b, settings)).toBe(6);
  });
});

describe("restaurantNow", () => {
  it("convierte a hora de Monterrey (UTC-6)", () => {
    expect(restaurantNow(new Date("2026-12-06T03:30:00Z"))).toEqual({ date: "2026-12-05", minutes: 21 * 60 + 30 });
  });
});

describe("isIsoDate", () => {
  it("acepta fechas reales y rechaza años incompletos o días inexistentes", () => {
    expect(isIsoDate("2026-12-21")).toBe(true);
    expect(isIsoDate("0002-12-21")).toBe(false);
    expect(isIsoDate("0202-12-21")).toBe(false);
    expect(isIsoDate("2026-02-31")).toBe(false);
    expect(isIsoDate("21/12/2026")).toBe(false);
  });
});
