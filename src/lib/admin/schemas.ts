/**
 * Validaciones del panel de administración (funciones puras, sin BD).
 * Se usan en las Server Actions y se prueban con Vitest.
 */
import { z } from "zod";
import { reservationStatus, tableShape, tableZone } from "@/db/schema";
import { isIsoDate, toMinutes } from "@/lib/reservations/time";

export type AdminResult = { ok: true } | { ok: false; message: string };

/** Primer mensaje de error legible de zod. */
export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Datos inválidos.";
}

/** "Cortes Premium" -> "cortes-premium" (sin acentos ni símbolos). */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida (usa HH:MM)");
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

/* ─────────── Reservaciones ─────────── */

export const statusSchema = z.enum(reservationStatus.enumValues);

/* ─────────── Menú ─────────── */

export const categorySchema = z.object({
  name: z.string().trim().min(2, "El nombre de la categoría es muy corto.").max(80),
  description: optionalText(300),
  section: z.enum(["food", "drinks"]),
});

/** Precio: vacío = "precio en sitio" (null); si no, pesos enteros. */
const priceSchema = z
  .union([z.literal(""), z.coerce.number().int("El precio va en pesos enteros.").min(0).max(100_000)])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const menuItemSchema = z.object({
  categoryId: z.coerce.number().int().positive("Elige una categoría."),
  name: z.string().trim().min(2, "El nombre del platillo es muy corto.").max(120),
  description: optionalText(500),
  priceMxn: priceSchema,
  isSignature: z.boolean(),
  isAvailable: z.boolean(),
});

/* ─────────── Horarios ─────────── */

export const daySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isClosed: z.boolean(),
    opensAt: hhmm.nullable(),
    closesAt: hhmm.nullable(),
    note: optionalText(160),
  })
  .superRefine((d, ctx) => {
    if (d.isClosed) return;
    if (!d.opensAt || !d.closesAt) {
      ctx.addIssue({ code: "custom", message: "Pon hora de apertura y de cierre, o marca el día como cerrado." });
    } else if (d.opensAt === d.closesAt) {
      ctx.addIssue({ code: "custom", message: "La apertura y el cierre no pueden ser iguales." });
    }
  })
  .transform((d) => (d.isClosed ? { ...d, opensAt: null, closesAt: null } : d));

export const weekSchema = z
  .array(daySchema)
  .length(7, "Faltan días de la semana.")
  .refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === 7, "Hay días repetidos.");

/** Minutos que el restaurante está abierto (cierre después de medianoche cuenta al día siguiente). */
export function openMinutes(opensAt: string, closesAt: string) {
  const open = toMinutes(opensAt);
  let close = toMinutes(closesAt);
  if (close <= open) close += 24 * 60;
  return close - open;
}

export const blockedDateSchema = z.object({
  date: z.string().refine(isIsoDate, "Fecha inválida."),
  reason: optionalText(160),
});

export const settingsSchema = z
  .object({
    slotMinutes: z.coerce.number().int().refine((n) => [15, 30, 60].includes(n), "Intervalo: 15, 30 o 60 min."),
    seatingMinutes: z.coerce.number().int().min(30, "Mínimo 30 min por mesa.").max(360),
    maxCovers: z.coerce.number().int().min(1, "El cupo debe ser al menos 1.").max(1000),
    maxPartySize: z.coerce.number().int().min(1).max(100),
    minAdvanceMinutes: z.coerce.number().int().min(0).max(10_080),
    maxDaysAhead: z.coerce.number().int().min(1).max(365),
    lastSeatingBeforeCloseMinutes: z.coerce.number().int().min(0).max(360),
    maxActivePerUser: z.coerce.number().int().min(1).max(20),
  })
  .refine((v) => v.maxPartySize <= v.maxCovers, {
    message: "Las personas por reservación no pueden ser más que el cupo total.",
    path: ["maxPartySize"],
  });

/* ─────────── Mesas ─────────── */

export const tableSchema = z
  .object({
    name: z.string().trim().min(1, "Ponle nombre o número a la mesa.").max(40),
    shape: z.enum(tableShape.enumValues),
    zone: z.enum(tableZone.enumValues),
    seats: z.coerce.number().int("Las sillas van en números enteros.").min(1, "Mínimo 1 silla.").max(30, "Máximo 30 sillas."),
    minSeats: z.coerce.number().int().min(1, "El mínimo de personas es 1."),
    isActive: z.boolean(),
  })
  .refine((t) => t.minSeats <= t.seats, { message: "El mínimo de personas no puede ser mayor que las sillas.", path: ["minSeats"] });
