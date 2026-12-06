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
  const [settings, hours, blocked, bookings] = await Promise.all([
    getReservationSettings(),
    getOpeningHours(),
    getDb()?.select().from(s.blockedDates).where(eq(s.blockedDates.date, date)).limit(1) ?? [],
    getDb()
      ?.select({ time: s.reservations.time, partySize: s.reservations.partySize })
      .from(s.reservations)
      .where(and(eq(s.reservations.date, date), inArray(s.reservations.status, ACTIVE_STATUSES))) ?? [],
  ]);
  return {
    settings,
    hours,
    blockedReason: blocked[0] ? (blocked[0].reason ?? null) : undefined,
    bookings,
  };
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
