import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/** Sesión actual (o null). Solo en el servidor. */
export async function getSession() {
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
