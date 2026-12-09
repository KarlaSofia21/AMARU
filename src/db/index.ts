import { neon, neonConfig } from "@neondatabase/serverless";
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
/**
 * Reintenta hasta 2 veces cuando la red falla ("fetch failed"), algo que pasa
 * de vez en cuando en redes locales inestables. No reintenta si la petición
 * fue cancelada a propósito (AbortError).
 */
neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      if (aborted || attempt >= 2) throw err;
      await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
    }
  }
};

const PLACEHOLDER_URL = "postgresql://user:pass@localhost.invalid/db";

export const db = drizzle(neon(process.env.DATABASE_URL ?? PLACEHOLDER_URL), { schema });

export function getDb() {
  return process.env.DATABASE_URL ? db : null;
}
