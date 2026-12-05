import type { HighlightEntry } from "@/lib/data";

export function Experience({ items }: { items: HighlightEntry[] }) {
  return (
    <section id="experiencia" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
      <p className="eyebrow">La experiencia</p>
      <h2 className="mt-4 font-display text-4xl md:text-5xl">Una noche que se descubre</h2>
      <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-cream/10 bg-cream/10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((h) => (
          <article key={h.title} className="bg-ink p-8">
            <h3 className="font-display text-2xl text-gold-soft">{h.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-cream/70">{h.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
