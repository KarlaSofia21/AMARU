import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, getDb } from "@/db";
import * as s from "@/db/schema";
import { reservationSettingsSeed } from "@/db/seed-data";
import { getOpeningHours } from "@/lib/data";
import { ACTIVE_STATUSES } from "./labels";
import type { Settings } from "./availability";

export async function getReservationSettings(): Promise<Settings & { maxActivePerUser: number }> {
  "use cache";
  cacheLife("hours");
  cacheTag("reservation-settings");
  const conn = getDb();
  if (!conn) return reservationSettingsSeed;
  const [row] = await conn.select().from(s.reservationSettings).limit(1);
  return row ?? reservationSettingsSeed;
}

/** Todo lo que el motor de disponibilidad necesita para una fecha. */
export async function getAvailabilityContext(date: string) {
  const [settings, hours, blocked, bookings, tables] = await Promise.all([
    getReservationSettings(),
    getOpeningHours(),
    getDb()?.select().from(s.blockedDates).where(eq(s.blockedDates.date, date)).limit(1) ?? [],
    getDb()
      ?.select({ time: s.reservations.time, partySize: s.reservations.partySize, tableId: s.reservations.tableId })
      .from(s.reservations)
      .where(and(eq(s.reservations.date, date), inArray(s.reservations.status, ACTIVE_STATUSES))) ?? [],
    getActiveTables(),
  ]);
  return {
    settings,
    hours,
    blockedReason: blocked[0] ? (blocked[0].reason ?? null) : undefined,
    bookings,
    tables,
  };
}

/** Mesas activas (las que se pueden reservar). Vacío = se usa el cupo general. */
export async function getActiveTables() {
  return (
    getDb()
      ?.select({ id: s.restaurantTables.id, seats: s.restaurantTables.seats, minSeats: s.restaurantTables.minSeats })
      .from(s.restaurantTables)
      .where(eq(s.restaurantTables.isActive, true)) ?? []
  );
}

export async function countActiveUpcoming(userId: string, today: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.reservations)
    .where(
      and(
        eq(s.reservations.userId, userId),
        inArray(s.reservations.status, ACTIVE_STATUSES),
        sql`${s.reservations.date} >= ${today}`,
      ),
    );
  return row?.n ?? 0;
}

export async function getUserReservations(userId: string) {
  return db
    .select()
    .from(s.reservations)
    .where(eq(s.reservations.userId, userId))
    .orderBy(desc(s.reservations.date), asc(s.reservations.time));
}

/** Mesa más grande activa (0 si no hay mesas). Cacheado; se invalida con la etiqueta "tables". */
export async function getBiggestTableSeats(): Promise<number> {
  "use cache";
  cacheLife("hours");
  cacheTag("tables");
  const conn = getDb();
  if (!conn) return 0;
  const [row] = await conn
    .select({ max: sql<number>`coalesce(max(${s.restaurantTables.seats}), 0)::int` })
    .from(s.restaurantTables)
    .where(eq(s.restaurantTables.isActive, true));
  return row?.max ?? 0;
}
