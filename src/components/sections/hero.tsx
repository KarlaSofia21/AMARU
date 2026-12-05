import Link from "next/link";
import type { Info } from "@/lib/data";

export function Hero({ info }: { info: Info }) {
  return (
    <section className="photo-placeholder relative isolate overflow-hidden">
      <div className="mx-auto flex min-h-[80vh] max-w-6xl flex-col justify-center px-6 py-24">
        <p className="eyebrow">Restaurant &amp; Bar · San Pedro G.G.</p>
        <h1 className="mt-6 max-w-3xl font-display text-5xl leading-tight text-cream md:text-7xl">
          {info.tagline}
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-cream/75">{info.description}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a href={info.reservationUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">
            Reservar mesa
          </a>
          <Link href="/menu" className="btn-ghost">
            Ver menú
          </Link>
        </div>
      </div>
    </section>
  );
}
