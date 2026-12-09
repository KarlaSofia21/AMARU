import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { CLOUDINARY_FOLDER, cloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

/**
 * Firma las subidas del widget de Cloudinary. Solo administradores.
 * El secreto (CLOUDINARY_API_SECRET) nunca sale del servidor.
 */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user.role !== "admin") {
    return Response.json({ error: "No autorizado" }, { status: 403 });
  }
  if (!isCloudinaryConfigured()) {
    return Response.json({ error: "Cloudinary no está configurado" }, { status: 500 });
  }

  const body = (await request.json().catch(() => null)) as { paramsToSign?: Record<string, string | number> } | null;
  const params = body?.paramsToSign;
  // Solo firmamos subidas dentro de la carpeta del sitio.
  if (!params || typeof params.folder !== "string" || !params.folder.startsWith(`${CLOUDINARY_FOLDER}/`)) {
    return Response.json({ error: "Parámetros inválidos" }, { status: 400 });
  }

  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return Response.json({ signature });
}
