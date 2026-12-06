import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";

/**
 * Configuración de autenticación (Better Auth).
 * - Correo + contraseña.
 * - Plugin `admin`: agrega `role` ("user" | "admin") y herramientas para
 *   administrar usuarios; lo usaremos en la fase del panel administrativo.
 * - Campo extra `phone` para contactar al comensal sobre su reservación.
 *
 * Si cambias algo aquí que afecte tablas, regenera el esquema:
 *   npm run auth:generate && npm run db:generate && npm run db:migrate
 */
export const auth = betterAuth({
  appName: "Amaru",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    // Verificación de correo y "olvidé mi contraseña" llegan en la fase de correos (Resend).
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false, input: true },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 días
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] }), nextCookies()], // nextCookies siempre al final
});

export type Session = typeof auth.$Infer.Session;
