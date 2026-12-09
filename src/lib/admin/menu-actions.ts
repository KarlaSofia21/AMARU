"use server";

import { and, asc, eq, ne, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import type { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { getAdminSession } from "@/lib/session";
import { type AdminResult, categorySchema, firstIssue, menuItemSchema, slugify } from "./schemas";

const DENIED: AdminResult = { ok: false, message: "Solo administradores." };

/* ─────────── Categorías ─────────── */

export async function saveCategoryAction(id: number | null, input: z.input<typeof categorySchema>): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const data = parsed.data;

  const slug = slugify(data.name) || `categoria-${Date.now()}`;
  const [clash] = await db
    .select({ id: s.menuCategories.id })
    .from(s.menuCategories)
    .where(id ? and(eq(s.menuCategories.slug, slug), ne(s.menuCategories.id, id)) : eq(s.menuCategories.slug, slug))
    .limit(1);
  if (clash) return { ok: false, message: "Ya existe una categoría con ese nombre." };

  if (id) {
    await db.update(s.menuCategories).set({ ...data, slug }).where(eq(s.menuCategories.id, id));
  } else {
    const [{ next }] = await db
      .select({ next: sql<number>`coalesce(max(${s.menuCategories.sortOrder}), -1)::int + 1` })
      .from(s.menuCategories);
    await db.insert(s.menuCategories).values({ ...data, slug, sortOrder: next });
  }
  updateTag("menu");
  return { ok: true };
}

/** Borra la categoría y TODOS sus platillos (on delete cascade). */
export async function deleteCategoryAction(id: number): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  await db.delete(s.menuCategories).where(eq(s.menuCategories.id, id));
  updateTag("menu");
  return { ok: true };
}

export async function moveCategoryAction(id: number, direction: -1 | 1): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const all = await db.select().from(s.menuCategories).orderBy(asc(s.menuCategories.sortOrder), asc(s.menuCategories.id));
  await swap(all, id, direction, (rowId, sortOrder) =>
    db.update(s.menuCategories).set({ sortOrder }).where(eq(s.menuCategories.id, rowId)),
  );
  updateTag("menu");
  return { ok: true };
}

/* ─────────── Platillos ─────────── */

export async function saveMenuItemAction(id: number | null, input: z.input<typeof menuItemSchema>): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = menuItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const data = parsed.data;

  const [cat] = await db.select({ id: s.menuCategories.id }).from(s.menuCategories).where(eq(s.menuCategories.id, data.categoryId)).limit(1);
  if (!cat) return { ok: false, message: "Esa categoría ya no existe." };

  if (id) {
    // Si cambia de categoría, pasa al final de la nueva.
    const [current] = await db.select().from(s.menuItems).where(eq(s.menuItems.id, id)).limit(1);
    if (!current) return { ok: false, message: "Ese platillo ya no existe." };
    const sortOrder = current.categoryId === data.categoryId ? current.sortOrder : await nextItemOrder(data.categoryId);
    await db.update(s.menuItems).set({ ...data, sortOrder }).where(eq(s.menuItems.id, id));
  } else {
    await db.insert(s.menuItems).values({ ...data, sortOrder: await nextItemOrder(data.categoryId) });
  }
  updateTag("menu");
  return { ok: true };
}

export async function deleteMenuItemAction(id: number): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  await db.delete(s.menuItems).where(eq(s.menuItems.id, id));
  updateTag("menu");
  return { ok: true };
}

export async function moveMenuItemAction(id: number, direction: -1 | 1): Promise<AdminResult> {
  if (!(await getAdminSession())) return DENIED;
  const [item] = await db.select().from(s.menuItems).where(eq(s.menuItems.id, id)).limit(1);
  if (!item) return { ok: true };
  const siblings = await db
    .select()
    .from(s.menuItems)
    .where(eq(s.menuItems.categoryId, item.categoryId))
    .orderBy(asc(s.menuItems.sortOrder), asc(s.menuItems.id));
  await swap(siblings, id, direction, (rowId, sortOrder) =>
    db.update(s.menuItems).set({ sortOrder }).where(eq(s.menuItems.id, rowId)),
  );
  updateTag("menu");
  return { ok: true };
}

/* ─────────── Utilidades ─────────── */

async function nextItemOrder(categoryId: number) {
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${s.menuItems.sortOrder}), -1)::int + 1` })
    .from(s.menuItems)
    .where(eq(s.menuItems.categoryId, categoryId));
  return next;
}

/** Intercambia una fila con su vecina y renumera sortOrder 0..n. */
async function swap<T extends { id: number; sortOrder: number }>(
  rows: T[],
  id: number,
  direction: -1 | 1,
  save: (id: number, sortOrder: number) => Promise<unknown>,
) {
  const i = rows.findIndex((r) => r.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  for (const [index, r] of rows.entries()) {
    if (r.sortOrder !== index) await save(r.id, index);
  }
}
