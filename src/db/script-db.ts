/**
 * Conexión para scripts de terminal (seed, make-admin).
 *
 * Usa el driver de WebSocket de Neon (el mismo que usa drizzle-kit migrate)
 * en lugar del driver HTTP. En algunas redes de Windows (adaptadores de
 * VirtualBox/VPN con IPv6 roto) el driver HTTP falla con "fetch failed",
 * mientras que el de WebSocket funciona. También preferimos IPv4.
 */
import { setDefaultResultOrder } from "node:dns";
import { Pool } from "@neondatabase/serverless";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

config({ path: [".env.local", ".env"], quiet: true });
setDefaultResultOrder("ipv4first");

export function getScriptDb() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en .env");
  const pool = new Pool({ connectionString: url });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

/** Imprime el error real (Drizzle/Neon lo envuelven en varias capas). */
export function printError(err: unknown) {
  let e = err as { message?: string; cause?: unknown; code?: string } | undefined;
  console.error("✖", e?.message ?? err);
  for (let depth = 0; e?.cause && depth < 4; depth++) {
    e = e.cause as typeof e;
    console.error("  causa:", e?.message ?? e, e?.code ? `(${e.code})` : "");
  }
}
