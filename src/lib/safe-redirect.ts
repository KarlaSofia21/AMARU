/** Solo permite volver a rutas internas (evita redirecciones a otros sitios). */
export function safeRedirect(target: string | null | undefined, fallback = "/perfil") {
  if (!target || !target.startsWith("/") || target.startsWith("//")) return fallback;
  return target;
}
