import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Cliente de base de datos (Neon serverless sobre HTTP, ideal para Vercel).
 * Devuelve null si no hay DATABASE_URL: el sitio usa entonces los datos
 * semilla locales (útil para desarrollo sin conexión y para builds de prueba).
 */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return drizzle(neon(url), { schema });
}
