import Link from "next/link";
import { CloudImage } from "@/components/media/cloud-image";
import type { HeroImage, Info } from "@/lib/data";

/**
 * Portada: texto a la izquierda y la foto en un marco de arco a la derecha.
 * La misma foto, muy desenfocada y oscurecida, llena el fondo. Así una foto de
 * baja resolución (p. ej. una captura de Instagram) se ve bien: nunca se estira
 * a pantalla completa con nitidez.
 */
export function Hero({ info, image }: { info: Info; image: HeroImage | null }) {
  return (
    <section className="relative isolate overflow-hidden bg-ink">
      {/* Fondo: foto desenfocada + velos */}
      <div className="absolute inset-0 -z-20" style={{ position: "absolute", inset: 0 }} aria-hidden>
        {image ? (
          <CloudImage publicId={image.publicId} alt="" sizes="60vw" blur="1500" priority className="scale-110 opacity-45" />
        ) : (
          <div className="photo-placeholder absolute inset-0" />
        )}
      </div>
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_40%,transparent_0%,var(--ink)_75%)]"
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink to-transparent" aria-hidden />
      <div className="grain absolute inset-0 -z-10" aria-hidden />

      <div className="mx-auto grid min-h-[86vh] max-w-6xl items-center gap-14 px-6 py-20 md:grid-cols-[1.15fr_0.85fr] md:py-24">
        <div>
          <p className="eyebrow">Restaurant &amp; Bar · San Pedro G.G.</p>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] text-cream md:text-7xl">{info.tagline}</h1>
          <div className="mt-8 h-px w-24 bg-gradient-to-r from-gold to-transparent" aria-hidden />
          <p className="mt-8 max-w-xl text-base leading-relaxed text-cream/75">{info.description}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/reservar" className="btn-gold">
              Reservar mesa
            </Link>
            <Link href="/menu" className="btn-ghost">
              Ver menú
            </Link>
          </div>
          <p className="mt-12 text-xs uppercase tracking-[0.3em] text-muted">
            Planta alta · San Carlos Valle&nbsp;&nbsp;·&nbsp;&nbsp;Valet parking
          </p>
        </div>

        {/* Marco de arco */}
        <div className="relative mx-auto w-full max-w-[22rem] md:max-w-sm">
          <div className="absolute -inset-3 rounded-t-full border border-gold/25" aria-hidden />
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-t-full border border-gold/40 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
            style={{ position: "relative", aspectRatio: "4 / 5" }}
          >
            {image ? (
              <>
                <CloudImage
                  publicId={image.publicId}
                  alt={image.alt}
                  sizes="(min-width: 768px) 24rem, 22rem"
                  priority
                  enhance
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" aria-hidden />
              </>
            ) : (
              <div className="photo-placeholder absolute inset-0 flex items-center justify-center">
                <span className="font-sans text-2xl tracking-[0.5em] text-gold/70">AMARU</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
