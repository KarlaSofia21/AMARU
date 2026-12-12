import { Reveal } from "@/components/media/reveal";
import type { HighlightEntry } from "@/lib/data";

export function Experience({ items }: { items: HighlightEntry[] }) {
  return (
    <section id="experiencia" className="mx-auto max-w-6xl 2xl:max-w-7xl scroll-mt-20 px-6 py-24 lg:py-32">
      <Reveal>
        <p className="eyebrow">La experiencia</p>
        <h2 className="mt-4 font-display text-4xl md:text-6xl">Una noche que se descubre</h2>
      </Reveal>
      <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-cream/10 bg-cream/10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((h, i) => (
          <Reveal as="article" key={h.title} delay={i * 110} className="bg-ink p-8 lg:p-10">
            <h3 className="font-display text-2xl text-gold-soft md:text-3xl">{h.title}</h3>
            <p className="mt-3 text-base leading-relaxed text-cream/75">{h.body}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
