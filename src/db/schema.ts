export * from "./auth-schema";

import { user } from "./auth-schema";
import {
  boolean,
  date,
  index,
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
  instagramHandle: varchar("instagram_handle", { length: 60 }),
  priceRange: varchar("price_range", { length: 60 }),
  heroImageId: varchar("hero_image_id", { length: 255 }), // public_id de Cloudinary para la portada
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
  imagePublicId: varchar("image_public_id", { length: 255 }), // public_id de Cloudinary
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
  publicId: varchar("public_id", { length: 255 }).notNull().unique(), // public_id de Cloudinary
  width: integer("width"),
  height: integer("height"),
  alt: varchar("alt", { length: 200 }).notNull(),
  credit: varchar("credit", { length: 120 }),
  isPermissionCleared: boolean("is_permission_cleared").notNull().default(false),
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/* ───────────────────────── Mesas ───────────────────────── */

export const tableShape = pgEnum("table_shape", ["round", "square", "rectangular", "high_top", "booth", "bar"]);
export const tableZone = pgEnum("table_zone", ["salon", "terraza", "barra", "privado"]);

/**
 * Mesas del restaurante. El motor de reservaciones asigna a cada grupo la
 * mesa libre más chica donde quepa (seats ≥ personas ≥ minSeats).
 */
export const restaurantTables = pgTable("restaurant_tables", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 40 }).notNull().unique(), // "Mesa 5", "Booth 2"
  shape: tableShape("shape").notNull().default("round"),
  zone: tableZone("zone").notNull().default("salon"),
  seats: smallint("seats").notNull(), // sillas
  minSeats: smallint("min_seats").notNull().default(1), // p. ej. no sentar a 1 persona en una mesa de 8
  isActive: boolean("is_active").notNull().default(true), // false = mantenimiento / no se reserva
  sortOrder: smallint("sort_order").notNull().default(0),
  ...timestamps,
});

/* ───────────────────────── Reservaciones ───────────────────────── */

/**
 * Reglas de reservación (una sola fila). Valores iniciales: POR CONFIRMAR
 * con el restaurante; se podrán editar desde el panel admin.
 */
export const reservationSettings = pgTable("reservation_settings", {
  id: serial("id").primaryKey(),
  slotMinutes: smallint("slot_minutes").notNull().default(30), // cada cuánto se ofrece un horario
  seatingMinutes: smallint("seating_minutes").notNull().default(120), // cuánto dura una mesa ocupada
  maxCovers: smallint("max_covers").notNull().default(60), // personas al mismo tiempo en el salón
  maxPartySize: smallint("max_party_size").notNull().default(10), // más que esto: llamar al restaurante
  minAdvanceMinutes: smallint("min_advance_minutes").notNull().default(60),
  maxDaysAhead: smallint("max_days_ahead").notNull().default(60),
  lastSeatingBeforeCloseMinutes: smallint("last_seating_before_close_minutes").notNull().default(90),
  maxActivePerUser: smallint("max_active_per_user").notNull().default(3),
});

export const reservationStatus = pgEnum("reservation_status", [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);

export const reservationOccasion = pgEnum("reservation_occasion", [
  "birthday",
  "anniversary",
  "date",
  "business",
  "celebration",
  "other",
]);

export const reservations = pgTable(
  "reservations",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 8 }).notNull().unique(), // código que ve el comensal, p. ej. "K7M2QX"
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(), // fecha local de Monterrey (YYYY-MM-DD)
    time: time("time").notNull(), // hora local de llegada
    partySize: smallint("party_size").notNull(),
    // Mesa asignada (null = reservación anterior al sistema de mesas o mesa borrada)
    tableId: integer("table_id").references(() => restaurantTables.id, { onDelete: "set null" }),
    status: reservationStatus("status").notNull().default("confirmed"),
    occasion: reservationOccasion("occasion"),
    specialRequest: varchar("special_request", { length: 500 }),
    // Copia de contacto al momento de reservar (por si el usuario cambia su perfil)
    contactName: varchar("contact_name", { length: 80 }).notNull(),
    contactPhone: varchar("contact_phone", { length: 20 }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("reservations_date_idx").on(t.date), index("reservations_user_idx").on(t.userId)],
);

/** Días sin reservaciones en línea (evento privado, mantenimiento, festivo…). */
export const blockedDates = pgTable("blocked_dates", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  reason: varchar("reason", { length: 160 }),
});

export type RestaurantInfo = typeof restaurantInfo.$inferSelect;
export type MenuCategory = typeof menuCategories.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type OpeningHour = typeof openingHours.$inferSelect;
export type Highlight = typeof highlights.$inferSelect;
export type GalleryImage = typeof galleryImages.$inferSelect;
export type ReservationSettings = typeof reservationSettings.$inferSelect;
export type RestaurantTable = typeof restaurantTables.$inferSelect;
export type TableShape = (typeof tableShape.enumValues)[number];
export type TableZone = (typeof tableZone.enumValues)[number];
export type Reservation = typeof reservations.$inferSelect;
export type ReservationStatus = (typeof reservationStatus.enumValues)[number];
export type ReservationOccasion = (typeof reservationOccasion.enumValues)[number];
