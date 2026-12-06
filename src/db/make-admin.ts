/**
 * Convierte una cuenta existente en administrador.
 * Uso: npm run make-admin -- correo@ejemplo.com
 */
import { eq } from "drizzle-orm";
import { user } from "./auth-schema";
import { getScriptDb, printError } from "./script-db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Indica el correo: npm run make-admin -- correo@ejemplo.com");
  const { db, close } = getScriptDb();
  const rows = await db.update(user).set({ role: "admin" }).where(eq(user.email, email)).returning({ id: user.id });
  await close();
  if (!rows.length) throw new Error(`No existe una cuenta con ${email}. Regístrala primero en /registro.`);
  console.log(`✔ ${email} ahora es administrador`);
}

main().catch((err) => {
  printError(err);
  process.exit(1);
});
