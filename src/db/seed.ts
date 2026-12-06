/**
 * Pobla la base de datos con el contenido de seed-data.ts.
 * Uso: npm run db:seed   (borra y vuelve a insertar el contenido)
 */
import { getScriptDb, printError } from "./script-db";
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
  const { db, close } = getScriptDb();

  // Todo en una transacción: si algo falla, no queda la BD a medias.
  await db.transaction(async (tx) => {
    await tx.delete(s.menuItems);
    await tx.delete(s.menuCategories);
    await tx.delete(s.openingHours);
    await tx.delete(s.highlights);
    await tx.delete(s.galleryImages);
    await tx.delete(s.restaurantInfo);
    await tx.delete(s.reservationSettings);
    // Las reservaciones y días bloqueados NO se borran: son datos reales de uso.

    await tx.insert(s.restaurantInfo).values(restaurantSeed);
    await tx.insert(s.openingHours).values(hoursSeed);
    await tx.insert(s.reservationSettings).values(reservationSettingsSeed);
    await tx.insert(s.highlights).values(highlightsSeed.map((h, i) => ({ ...h, sortOrder: i })));
    if (gallerySeed.length) {
      await tx.insert(s.galleryImages).values(gallerySeed.map((g, i) => ({ ...g, sortOrder: i })));
    }

    for (const [ci, cat] of menuSeed.entries()) {
      const [row] = await tx
        .insert(s.menuCategories)
        .values({ slug: cat.slug, name: cat.name, section: cat.section, description: cat.description, sortOrder: ci })
        .returning({ id: s.menuCategories.id });
      await tx.insert(s.menuItems).values(
        cat.items.map((item, ii) => ({ ...item, categoryId: row.id, sortOrder: ii })),
      );
    }
  });

  console.log("✔ Datos semilla cargados");
  await close();
}

main().catch((err) => {
  printError(err);
  process.exit(1);
});
