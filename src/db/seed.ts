/**
 * Pobla la base de datos con el contenido de seed-data.ts.
 * Uso: npm run db:seed   (borra y vuelve a insertar el contenido)
 */
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });

import { getDb } from "./index";
import * as s from "./schema";
import {
  gallerySeed,
  highlightsSeed,
  hoursSeed,
  menuSeed,
  reservationSettingsSeed,
  restaurantSeed,
} from "./seed-data";

async function main() {
  const db = getDb();
  if (!db) throw new Error("Falta DATABASE_URL en .env.local");

  // neon-http no soporta transacciones interactivas; el orden importa por las FK.
  await db.delete(s.menuItems);
  await db.delete(s.menuCategories);
  await db.delete(s.openingHours);
  await db.delete(s.highlights);
  await db.delete(s.galleryImages);
  await db.delete(s.restaurantInfo);
  await db.delete(s.reservationSettings);
  // Las reservaciones y días bloqueados NO se borran: son datos reales de uso.

  await db.insert(s.restaurantInfo).values(restaurantSeed);
  await db.insert(s.openingHours).values(hoursSeed);
  await db.insert(s.reservationSettings).values(reservationSettingsSeed);
  await db.insert(s.highlights).values(highlightsSeed.map((h, i) => ({ ...h, sortOrder: i })));
  if (gallerySeed.length) {
    await db.insert(s.galleryImages).values(gallerySeed.map((g, i) => ({ ...g, sortOrder: i })));
  }

  for (const [ci, cat] of menuSeed.entries()) {
    const [row] = await db
      .insert(s.menuCategories)
      .values({ slug: cat.slug, name: cat.name, section: cat.section, description: cat.description, sortOrder: ci })
      .returning({ id: s.menuCategories.id });
    await db.insert(s.menuItems).values(
      cat.items.map((item, ii) => ({ ...item, categoryId: row.id, sortOrder: ii })),
    );
  }

  console.log("✔ Datos semilla cargados");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
