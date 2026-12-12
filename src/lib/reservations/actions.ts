"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { auth } from "@/lib/auth";
import { computeAvailability, pickTable, type AvailabilityResult } from "./availability";
import { ACTIVE_STATUSES } from "./labels";
import { countActiveUpcoming, getAvailabilityContext } from "./queries";
import { isIsoDate, restaurantNow, toMinutes } from "./time";

const dateSchema = z.string().refine(isIsoDate, "Fecha inválida");
const partySchema = z.coerce.number().int().min(1).max(50);

/** Horarios disponibles para una fecha y número de personas (no requiere sesión). */
export async function getAvailabilityAction(date: string, partySize: number): Promise<AvailabilityResult> {
  const parsed = z.object({ date: dateSchema, partySize: partySchema }).safeParse({ date, partySize });
  if (!parsed.success) return { ok: false, reason: "past", message: "Revisa la fecha y el número de personas." };

  const ctx = await getAvailabilityContext(parsed.data.date);
  return computeAvailability({ ...ctx, ...parsed.data, now: restaurantNow() });
}

const reservationSchema = z.object({
  date: dateSchema,
  time: z.string().regex(/^\d{2}:\d{2}$/, "Elige un horario"),
  partySize: partySchema,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+ ()-]{10,20}$/, "Escribe un teléfono válido (10 dígitos)"),
  occasion: z.enum(s.reservationOccasion.enumValues).optional().or(z.literal("").transform(() => undefined)),
  specialRequest: z.string().trim().max(500).optional(),
});

export type ReservationInput = z.input<typeof reservationSchema>;
export type CreateResult = { ok: true; code: string } | { ok: false; message: string; needsLogin?: boolean; slotsChanged?: boolean };

export async function createReservationAction(input: ReservationInput): Promise<CreateResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Inicia sesión para confirmar tu reservación.", needsLogin: true };

  const parsed = reservationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const data = parsed.data;

  // 1. Reglas de negocio (horario, anticipación, días bloqueados, capacidad)
  const now = restaurantNow();
  const ctx = await getAvailabilityContext(data.date);
  const availability = computeAvailability({ ...ctx, date: data.date, partySize: data.partySize, now });
  if (!availability.ok) return { ok: false, message: availability.message, slotsChanged: true };
  const slot = availability.slots.find((sl) => sl.time === data.time);
  if (!slot) return { ok: false, message: "Ese horario no está disponible. Elige otro.", slotsChanged: true };
  if (!slot.available) return { ok: false, message: "Ese horario se acaba de llenar. Elige otro.", slotsChanged: true };

  // 2. Límite de reservaciones activas por usuario
  const active = await countActiveUpcoming(session.user.id, now.date);
  if (active >= ctx.settings.maxActivePerUser) {
    return {
      ok: false,
      message: `Ya tienes ${active} reservaciones próximas. Cancela alguna desde tu perfil para hacer otra.`,
    };
  }

  // 3. Inserción condicional: vuelve a comprobar la capacidad en la misma
  //    sentencia SQL para reducir el riesgo de sobrecupo si dos personas
  //    reservan al mismo tiempo.
  const code = generateCode();
  const seatingSeconds = ctx.settings.seatingMinutes * 60;
  const table = ctx.tables.length > 0 ? pickTable(toMinutes(data.time), data.partySize, ctx.bookings, ctx.tables, ctx.settings) : null;
  if (ctx.tables.length > 0 && !table) return { ok: false, message: "Ese horario se acaba de llenar. Elige otro.", slotsChanged: true };

  const capacityCheck = table
    ? // Por mesa: que nadie más tenga ESA mesa en ese rango de tiempo.
      sql`not exists (
        select 1 from ${s.reservations}
        where table_id = ${table.id} and date = ${data.date}::date
          and status in ('pending', 'confirmed')
          and abs(extract(epoch from (time - ${data.time}::time))) < ${seatingSeconds}
      )`
    : // Por cupo general (todavía no hay mesas registradas).
      sql`(
        select coalesce(sum(party_size), 0) from ${s.reservations}
        where date = ${data.date}::date
          and status in ('pending', 'confirmed')
          and abs(extract(epoch from (time - ${data.time}::time))) < ${seatingSeconds}
      ) + ${data.partySize}::int <= ${ctx.settings.maxCovers}::int`;

  const result = await db.execute<{ code: string }>(sql`
    insert into ${s.reservations}
      (code, user_id, date, time, party_size, table_id, status, occasion, special_request, contact_name, contact_phone)
    select ${code}, ${session.user.id}, ${data.date}::date, ${data.time}::time, ${data.partySize}::smallint,
           ${table?.id ?? null}::int, 'confirmed'::reservation_status, ${data.occasion ?? null}::reservation_occasion,
           ${data.specialRequest || null}, ${session.user.name}, ${data.phone}
    where ${capacityCheck}
    returning code
  `);
  if (result.rows.length === 0) return { ok: false, message: "Ese horario se acaba de llenar. Elige otro.", slotsChanged: true };

  // Guardamos el teléfono en el perfil si no tenía uno.
  if (!session.user.phone) {
    await db.update(s.user).set({ phone: data.phone }).where(eq(s.user.id, session.user.id));
  }

  return { ok: true, code: result.rows[0].code };
}

export async function cancelReservationAction(id: number): Promise<{ ok: boolean; message?: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Tu sesión expiró. Vuelve a iniciar sesión." };

  const [r] = await db
    .select()
    .from(s.reservations)
    .where(and(eq(s.reservations.id, id), eq(s.reservations.userId, session.user.id)))
    .limit(1);
  if (!r) return { ok: false, message: "No encontramos esa reservación." };
  if (!ACTIVE_STATUSES.includes(r.status as (typeof ACTIVE_STATUSES)[number])) {
    return { ok: false, message: "Esta reservación ya no se puede cancelar." };
  }
  const now = restaurantNow();
  if (r.date < now.date || (r.date === now.date && toMinutes(r.time) <= now.minutes)) {
    return { ok: false, message: "Esta reservación ya pasó." };
  }

  await db
    .update(s.reservations)
    .set({ status: "cancelled", cancelledAt: new Date() })
    .where(and(eq(s.reservations.id, id), inArray(s.reservations.status, ACTIVE_STATUSES)));
  return { ok: true };
}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O, 1/I/L
function generateCode(length = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
