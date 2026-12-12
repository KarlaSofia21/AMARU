import { CloudImage } from "@/components/media/cloud-image";
import { Reveal } from "@/components/media/reveal";
import type { GalleryEntry } from "@/lib/data";

export function Gallery({ images }: { images: GalleryEntry[] }) {
  return (
    <section className="bg-ink-soft">
      <div className="mx-auto max-w-6xl 2xl:max-w-7xl px-6 py-24 lg:py-32">
        <Reveal>
          <p className="eyebrow">Galería</p>
          <h2 className="mt-4 font-display text-4xl md:text-6xl">El ambiente</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {images.length > 0
            ? images.map((img, i) => (
                <Reveal as="figure" key={img.publicId} delay={(i % 4) * 90} className="zoom-on-hover relative aspect-square overflow-hidden rounded-xl">
                  <CloudImage publicId={img.publicId} alt={img.alt} sizes="(min-width: 768px) 25vw, 50vw" />
                  {img.credit && (
                    <figcaption className="absolute bottom-2 right-3 text-xs text-cream/70">{img.credit}</figcaption>
                  )}
                </Reveal>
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
