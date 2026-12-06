/**
 * Convierte una cuenta existente en administrador.
 * Uso: npm run make-admin -- correo@ejemplo.com
 */
import { config } from "dotenv";
config({ path: [".env.local", ".env"], quiet: true });

import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { user } from "./auth-schema";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Indica el correo: npm run make-admin -- correo@ejemplo.com");
  const db = getDb();
  if (!db) throw new Error("Falta DATABASE_URL");
  const rows = await db.update(user).set({ role: "admin" }).where(eq(user.email, email)).returning({ id: user.id });
  if (!rows.length) throw new Error(`No existe una cuenta con ${email}. Regístrala primero en /registro.`);
  console.log(`✔ ${email} ahora es administrador`);
}

main().catch((err) => {
  console.error("✖", err.message ?? err);
  // Drizzle envuelve el error real de Postgres/Neon en `cause`.
  if (err.cause) console.error("Causa:", err.cause.message ?? err.cause, err.cause.code ? `(código ${err.cause.code})` : "");
  process.exit(1);
});
