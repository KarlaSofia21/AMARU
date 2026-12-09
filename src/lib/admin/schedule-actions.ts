"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import type { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { getAdminSession } from "@/lib/session";
import { type AdminResult, blockedDateSchema, firstIssue, settingsSchema, weekSchema } from "./schemas";

const DENIED: AdminResult = { ok: false, message: "Solo administradores." };

/** Guarda el horario de los 7 días. */
export async function saveOpeningHoursAction(input: z.input<typeof weekSchema>): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = weekSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  for (const day of parsed.data) {
    await db
      .insert(s.openingHours)
      .values(day)
      .onConflictDoUpdate({
        target: s.openingHours.dayOfWeek,
        set: { isClosed: day.isClosed, opensAt: day.opensAt, closesAt: day.closesAt, note: day.note },
      });
  }
  updateTag("hours");
  return { ok: true };
}

/** Bloquea una fecha: ese día no se aceptan reservaciones en línea. */
export async function addBlockedDateAction(input: z.input<typeof blockedDateSchema>): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = blockedDateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  await db
    .insert(s.blockedDates)
    .values(parsed.data)
    .onConflictDoUpdate({ target: s.blockedDates.date, set: { reason: parsed.data.reason } });
  return { ok: true };
}

export async function removeBlockedDateAction(id: number): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  await db.delete(s.blockedDates).where(eq(s.blockedDates.id, id));
  return { ok: true };
}

/** Reglas del sistema de reservaciones (una sola fila). */
export async function saveReservationSettingsAction(input: z.input<typeof settingsSchema>): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const [row] = await db.select({ id: s.reservationSettings.id }).from(s.reservationSettings).limit(1);
  if (row) await db.update(s.reservationSettings).set(parsed.data).where(eq(s.reservationSettings.id, row.id));
  else await db.insert(s.reservationSettings).values(parsed.data);
  updateTag("reservation-settings");
  return { ok: true };
}
