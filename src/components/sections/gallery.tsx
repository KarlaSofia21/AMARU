import { CloudImage } from "@/components/media/cloud-image";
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
                <figure key={img.publicId} className="relative aspect-square overflow-hidden rounded-xl">
                  <CloudImage publicId={img.publicId} alt={img.alt} sizes="(min-width: 768px) 25vw, 50vw" />
                  {img.credit && (
                    <figcaption className="absolute bottom-2 right-3 text-[10px] text-cream/70">{img.credit}</figcaption>
                  )}
                </figure>
              ))
            : Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-xl">
                  <CloudImage publicId={null} alt="" sizes="25vw" placeholderLabel="Foto pendiente de autorización" />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
