"use server";

import { asc, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { CLOUDINARY_FOLDER, cloudinary } from "@/lib/cloudinary";
import { getAdminSession } from "@/lib/session";

type Result = { ok: true } | { ok: false; message: string };
const DENIED: Result = { ok: false, message: "Solo administradores." };

function refreshPublicPages() {
  updateTag("gallery");
  updateTag("info");
  updateTag("menu");
}

const uploadSchema = z.object({
  publicId: z.string().startsWith(`${CLOUDINARY_FOLDER}/`).max(255),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

/** Registra en la BD una imagen recién subida a Cloudinary. Entra SIN permiso de publicación. */
export async function addGalleryImageAction(input: z.input<typeof uploadSchema>): Promise<Result> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Imagen inválida." };

  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${s.galleryImages.sortOrder}), -1)::int + 1` })
    .from(s.galleryImages);
  await db
    .insert(s.galleryImages)
    .values({ ...parsed.data, alt: "Fotografía de Amaru", isPermissionCleared: false, sortOrder: next })
    .onConflictDoNothing();
  refreshPublicPages();
  return { ok: true };
}

const updateSchema = z.object({
  alt: z.string().trim().min(3, "Describe la foto (mínimo 3 letras).").max(200),
  credit: z.string().trim().max(120).optional(),
  isPermissionCleared: z.boolean(),
  menuItemId: z.number().int().positive().nullable().optional(),
});

export async function updateGalleryImageAction(id: number, input: z.input<typeof updateSchema>): Promise<Result> {
  if (!(await getAdminSession())) return DENIED;
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const { menuItemId, ...data } = parsed.data;

  const [img] = await db
    .update(s.galleryImages)
    .set({ ...data, credit: data.credit || null })
    .where(eq(s.galleryImages.id, id))
    .returning();
  if (!img) return { ok: false, message: "No existe esa imagen." };

  // Sin permiso, la foto no puede aparecer en ningún lado del sitio.
  if (!img.isPermissionCleared) await unlinkEverywhere(img.publicId);

  // Asignar (o quitar) la foto a un platillo.
  if (menuItemId !== undefined) {
    await db.update(s.menuItems).set({ imagePublicId: null }).where(eq(s.menuItems.imagePublicId, img.publicId));
    if (menuItemId !== null) {
      if (!img.isPermissionCleared) return { ok: false, message: "Marca primero que tienes permiso para publicarla." };
      await db.update(s.menuItems).set({ imagePublicId: img.publicId }).where(eq(s.menuItems.id, menuItemId));
    }
  }

  refreshPublicPages();
  return { ok: true };
}

/** Usa una foto como portada (o quita la portada con id = null). */
export async function setHeroImageAction(id: number | null): Promise<Result> {
  if (!(await getAdminSession())) return DENIED;
  let publicId: string | null = null;
  if (id !== null) {
    const [img] = await db.select().from(s.galleryImages).where(eq(s.galleryImages.id, id)).limit(1);
    if (!img) return { ok: false, message: "No existe esa imagen." };
    if (!img.isPermissionCleared) return { ok: false, message: "Marca primero que tienes permiso para publicarla." };
    publicId = img.publicId;
  }
  await db.update(s.restaurantInfo).set({ heroImageId: publicId });
  refreshPublicPages();
  return { ok: true };
}

export async function deleteGalleryImageAction(id: number): Promise<Result> {
  if (!(await getAdminSession())) return DENIED;
  const [img] = await db.select().from(s.galleryImages).where(eq(s.galleryImages.id, id)).limit(1);
  if (!img) return { ok: true };

  try {
    await cloudinary.uploader.destroy(img.publicId, { invalidate: true });
  } catch {
    return { ok: false, message: "No se pudo borrar en Cloudinary. Intenta de nuevo." };
  }
  await unlinkEverywhere(img.publicId);
  await db.delete(s.galleryImages).where(eq(s.galleryImages.id, id));
  refreshPublicPages();
  return { ok: true };
}

/** Mueve una foto una posición antes (-1) o después (+1) en la galería. */
export async function moveGalleryImageAction(id: number, direction: -1 | 1): Promise<Result> {
  if (!(await getAdminSession())) return DENIED;
  const all = await db.select().from(s.galleryImages).orderBy(asc(s.galleryImages.sortOrder), asc(s.galleryImages.id));
  const i = all.findIndex((g) => g.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= all.length) return { ok: true };
  [all[i], all[j]] = [all[j], all[i]];
  for (const [index, g] of all.entries()) {
    if (g.sortOrder !== index) await db.update(s.galleryImages).set({ sortOrder: index }).where(eq(s.galleryImages.id, g.id));
  }
  refreshPublicPages();
  return { ok: true };
}

async function unlinkEverywhere(publicId: string) {
  await db.update(s.restaurantInfo).set({ heroImageId: null }).where(eq(s.restaurantInfo.heroImageId, publicId));
  await db.update(s.menuItems).set({ imagePublicId: null }).where(eq(s.menuItems.imagePublicId, publicId));
}
