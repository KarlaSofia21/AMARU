"use client";

import Image, { type ImageLoader } from "next/image";

type Props = {
  publicId: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Texto del marcador cuando todavía no hay foto. */
  placeholderLabel?: string;
  /** Mejora automática de color/contraste y nitidez (útil para fotos pequeñas). */
  enhance?: boolean;
  /** Desenfoque de Cloudinary (p. ej. "1500") para fondos. */
  blur?: string;
};

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/**
 * Arma la URL de Cloudinary con las transformaciones en el texto de la URL.
 * Es una función pura: genera exactamente lo mismo en el servidor y en el
 * navegador, así no hay error de hidratación.
 */
function cloudinaryLoader(effects: string): ImageLoader {
  return ({ src, width, quality }) => {
    const q = quality ? `q_${quality}` : "q_auto";
    return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${effects}c_limit,w_${width}/f_auto/${q}/${src}`;
  };
}

const LOADERS = {
  plain: cloudinaryLoader(""),
  enhance: cloudinaryLoader("e_improve/e_sharpen/"),
};

/**
 * Imagen optimizada por Cloudinary (formato y calidad automáticos, tamaños
 * responsivos). Ocupa todo su contenedor, que DEBE tener posición (relative o
 * absolute) y altura. Si no hay foto o Cloudinary no está configurado, muestra
 * el marcador dorado.
 */
export function CloudImage({ publicId, alt, sizes, className = "", priority, placeholderLabel, enhance, blur }: Props) {
  if (!publicId || !CLOUD_NAME) {
    return (
      <div className="photo-placeholder absolute inset-0 flex items-end p-4 text-xs text-muted" aria-hidden={!placeholderLabel}>
        {placeholderLabel}
      </div>
    );
  }
  const loader = blur ? cloudinaryLoader(`e_blur:${blur}/`) : enhance ? LOADERS.enhance : LOADERS.plain;
  return (
    <Image
      loader={loader}
      src={publicId}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}
