"use client";

import { CldUploadWidget } from "next-cloudinary";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addGalleryImageAction } from "@/lib/admin/image-actions";

type Props = { cloudName: string; apiKey: string; folder: string };

/** Botón que abre el widget de Cloudinary. Las subidas van firmadas por /api/cloudinary/sign. */
export function ImageUploader({ cloudName, apiKey, folder }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <CldUploadWidget
        signatureEndpoint="/api/cloudinary/sign"
        config={{ cloud: { cloudName, apiKey } }}
        options={{
          folder,
          multiple: true,
          maxFiles: 10,
          maxFileSize: 10_000_000, // 10 MB
          sources: ["local", "url", "camera"],
          resourceType: "image",
          clientAllowedFormats: ["jpg", "jpeg", "png", "webp", "heic", "avif"],
          language: "es",
        }}
        onSuccess={async (result) => {
          if (typeof result.info !== "object" || !result.info) return;
          const res = await addGalleryImageAction({
            publicId: result.info.public_id,
            width: result.info.width,
            height: result.info.height,
          });
          if (!res.ok) setError(res.message);
        }}
        onQueuesEnd={() => router.refresh()}
        onError={() => setError("La subida falló. Revisa tu conexión y las variables de Cloudinary.")}
      >
        {({ open, isLoading }) => (
          <button type="button" onClick={() => open()} disabled={isLoading} className="btn-gold disabled:opacity-60">
            {isLoading ? "Cargando…" : "Subir fotos"}
          </button>
        )}
      </CldUploadWidget>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
