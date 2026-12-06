import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Cliente de base de datos (Neon serverless sobre HTTP, ideal para Vercel).
 *
 * - `getDb()` devuelve null si no hay DATABASE_URL: el contenido público
 *   (menú, horarios…) usa entonces los datos semilla locales.
 * - `db` siempre existe y lo usa la autenticación. Sin DATABASE_URL apunta a
 *   una URL de relleno: el build funciona, pero login/registro fallarán.
 */
const PLACEHOLDER_URL = "postgresql://user:pass@localhost.invalid/db";

export const db = drizzle(neon(process.env.DATABASE_URL ?? PLACEHOLDER_URL), { schema });

export function getDb() {
  return process.env.DATABASE_URL ? db : null;
}
