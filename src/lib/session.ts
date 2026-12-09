import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/** Sesión actual (o null). Solo en el servidor. */
export async function getSession() {
  // La sesión depende de la petición (cookies) y Better Auth usa la hora actual:
  // io() le indica a Next que esto se resuelve al momento, no al prerenderizar.
  await io();
  return auth.api.getSession({ headers: await headers() });
}

/** Exige sesión; si no hay, manda a /login y vuelve después a `from`. */
export async function requireSession(from: string) {
  const session = await getSession();
  if (!session) redirect(`/login?from=${encodeURIComponent(from)}`);
  return session;
}

/** Exige rol admin (se usará en /admin). */
export async function requireAdmin() {
  const session = await requireSession("/admin");
  if (session.user.role !== "admin") redirect("/");
  return session;
}

/** Para Server Actions: devuelve la sesión si es admin, o null (sin redirigir). */
export async function getAdminSession() {
  const session = await getSession();
  return session?.user.role === "admin" ? session : null;
}
