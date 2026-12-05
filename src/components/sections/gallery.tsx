import Image from "next/image";
import type { GalleryEntry } from "@/lib/data";

export function Gallery({ images }: { images: GalleryEntry[] }) {
  return (
    <section className="bg-ink-soft">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <p className="eyebrow">Galería</p>
        <h2 className="mt-4 font-display text-4xl">El ambiente</h2>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {images.length > 0
            ? images.map((img) => (
                <figure key={img.src} className="relative aspect-square overflow-hidden rounded-xl">
                  <Image src={img.src} alt={img.alt} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
                </figure>
              ))
            : Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="photo-placeholder flex aspect-square items-end rounded-xl p-4 text-xs text-muted"
                >
                  Foto pendiente de autorización
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
