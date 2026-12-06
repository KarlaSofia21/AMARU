export * from "./auth-schema";

import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  time,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Modelo de datos de Amaru.
 * Todo el contenido editable del sitio vive aquí para que, más adelante,
 * se pueda administrar sin tocar código (panel admin o Drizzle Studio).
 */

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

/** Datos generales del restaurante (una sola fila). */
export const restaurantInfo = pgTable("restaurant_info", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  tagline: varchar("tagline", { length: 160 }).notNull(),
  description: text("description").notNull(),
  addressLine: varchar("address_line", { length: 200 }).notNull(),
  addressDetail: varchar("address_detail", { length: 200 }),
  city: varchar("city", { length: 80 }).notNull(),
  postalCode: varchar("postal_code", { length: 10 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  mapsUrl: text("maps_url"),
  reservationUrl: text("reservation_url").notNull(),
  instagramHandle: varchar("instagram_handle", { length: 60 }),
  priceRange: varchar("price_range", { length: 60 }),
  reservationPolicy: text("reservation_policy"),
  ...timestamps,
});

export const menuSection = pgEnum("menu_section", ["food", "drinks"]);

/** Categorías del menú: Entradas, Cortes, Fuertes, Postres, Coctelería... */
export const menuCategories = pgTable("menu_categories", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 60 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description"),
  section: menuSection("section").notNull().default("food"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/** Platillos y bebidas. El precio es opcional porque aún no tenemos el menú oficial. */
export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => menuCategories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  priceMxn: integer("price_mxn"), // en pesos enteros; null = "precio en sitio"
  isSignature: boolean("is_signature").notNull().default(false),
  isAvailable: boolean("is_available").notNull().default(true),
  imageUrl: text("image_url"),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/** Horario semanal. dayOfWeek: 0 = domingo … 6 = sábado (igual que Date#getDay). */
export const openingHours = pgTable("opening_hours", {
  id: serial("id").primaryKey(),
  dayOfWeek: smallint("day_of_week").notNull().unique(),
  isClosed: boolean("is_closed").notNull().default(false),
  opensAt: time("opens_at"),
  closesAt: time("closes_at"), // puede ser menor que opensAt (cierra después de medianoche)
  note: varchar("note", { length: 160 }),
});

/** Bloques de "La experiencia": ambiente, mixología, valet, etc. */
export const highlights = pgTable("highlights", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 80 }).notNull(),
  body: text("body").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

/**
 * Galería. Solo se publican imágenes con permiso explícito del restaurante
 * (isPermissionCleared = true). Las fotos de Instagram pertenecen a Amaru.
 */
export const galleryImages = pgTable("gallery_images", {
  id: serial("id").primaryKey(),
  src: text("src").notNull(),
  alt: varchar("alt", { length: 200 }).notNull(),
  credit: varchar("credit", { length: 120 }),
  isPermissionCleared: boolean("is_permission_cleared").notNull().default(false),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

export type RestaurantInfo = typeof restaurantInfo.$inferSelect;
export type MenuCategory = typeof menuCategories.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type OpeningHour = typeof openingHours.$inferSelect;
export type Highlight = typeof highlights.$inferSelect;
export type GalleryImage = typeof galleryImages.$inferSelect;
