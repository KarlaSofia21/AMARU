"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { getAdminSession } from "@/lib/session";
import { type AdminResult, statusSchema } from "./schemas";

/** Cambia el estado de una reservación (confirmar, completar, cancelar, no asistió). */
export async function setReservationStatusAction(id: number, status: string): Promise<AdminResult> {
  if (!(await getAdminSession())) return { ok: false, message: "Solo administradores." };
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success || !Number.isInteger(id)) return { ok: false, message: "Estado inválido." };

  const [row] = await db
    .update(s.reservations)
    .set({ status: parsed.data, cancelledAt: parsed.data === "cancelled" ? new Date() : null })
    .where(eq(s.reservations.id, id))
    .returning({ id: s.reservations.id });
  if (!row) return { ok: false, message: "No existe esa reservación." };
  return { ok: true };
}
