import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import {
  gallerySeed,
  highlightsSeed,
  hoursSeed,
  menuSeed,
  restaurantSeed,
} from "@/db/seed-data";

/**
 * Capa de acceso a datos. Los componentes nunca consultan la BD directamente:
 * siempre pasan por aquí. Cada función se cachea ("use cache") y se puede
 * invalidar por etiqueta con revalidateTag("menu"), etc.
 */

export type Info = typeof restaurantSeed & { heroImageId?: string | null };
export type Day = { dayOfWeek: number; isClosed: boolean; opensAt: string | null; closesAt: string | null; note?: string | null };
export type MenuEntry = {
  name: string;
  description?: string | null;
  priceMxn?: number | null;
  isSignature?: boolean;
  imagePublicId?: string | null;
};
export type MenuGroup = { slug: string; name: string; section: "food" | "drinks"; description?: string | null; items: MenuEntry[] };
export type HighlightEntry = { title: string; body: string };
export type GalleryEntry = { publicId: string; alt: string; credit?: string | null; width?: number | null; height?: number | null };

export async function getRestaurantInfo(): Promise<Info> {
  "use cache";
  cacheLife("hours");
  cacheTag("info");
  const db = getDb();
  if (!db) return restaurantSeed;
  const [row] = await db.select().from(s.restaurantInfo).limit(1);
  return row ? { ...restaurantSeed, ...stripNulls(row) } : restaurantSeed;
}

export async function getOpeningHours(): Promise<Day[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("hours");
  const db = getDb();
  if (!db) return hoursSeed;
  const rows = await db.select().from(s.openingHours).orderBy(asc(s.openingHours.dayOfWeek));
  return rows.map((r) => ({ ...r, opensAt: r.opensAt?.slice(0, 5) ?? null, closesAt: r.closesAt?.slice(0, 5) ?? null }));
}

export async function getMenu(): Promise<MenuGroup[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("menu");
  const db = getDb();
  if (!db) return menuSeed;
  const cats = await db.select().from(s.menuCategories).orderBy(asc(s.menuCategories.sortOrder));
  const items = await db
    .select()
    .from(s.menuItems)
    .where(eq(s.menuItems.isAvailable, true))
    .orderBy(asc(s.menuItems.sortOrder));
  return cats.map((c) => ({ ...c, items: items.filter((i) => i.categoryId === c.id) }));
}

export async function getSignatureDishes(): Promise<MenuEntry[]> {
  const menu = await getMenu();
  return menu.flatMap((c) => c.items.filter((i) => i.isSignature));
}

export async function getHighlights(): Promise<HighlightEntry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("highlights");
  const db = getDb();
  if (!db) return highlightsSeed;
  return db.select().from(s.highlights).orderBy(asc(s.highlights.sortOrder));
}

export async function getGallery(): Promise<GalleryEntry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("gallery");
  const db = getDb();
  if (!db) return gallerySeed.filter((g) => g.isPermissionCleared);
  return db
    .select()
    .from(s.galleryImages)
    .where(eq(s.galleryImages.isPermissionCleared, true))
    .orderBy(asc(s.galleryImages.sortOrder));
}

function stripNulls<T extends Record<string, unknown>>(obj: T) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null)) as Partial<Info>;
}

export type HeroImage = { publicId: string; alt: string; width: number | null; height: number | null };

/** Foto de portada (solo si tiene permiso de publicación). */
export async function getHeroImage(): Promise<HeroImage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("info");
  cacheTag("gallery");
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .select({
      publicId: s.galleryImages.publicId,
      alt: s.galleryImages.alt,
      width: s.galleryImages.width,
      height: s.galleryImages.height,
    })
    .from(s.restaurantInfo)
    .innerJoin(s.galleryImages, eq(s.galleryImages.publicId, s.restaurantInfo.heroImageId))
    .where(eq(s.galleryImages.isPermissionCleared, true))
    .limit(1);
  return row ?? null;
}
