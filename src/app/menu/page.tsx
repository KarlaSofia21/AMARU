import type { Metadata } from "next";
import { getMenu, getRestaurantInfo } from "@/lib/data";

export const metadata: Metadata = {
  title: "Menú",
  description: "Entradas, cortes a la ceniza, platos fuertes, postres y coctelería de autor.",
};

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default async function MenuPage() {
  const [menu, info] = await Promise.all([getMenu(), getRestaurantInfo()]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-20">
      <p className="eyebrow">Carta</p>
      <h1 className="mt-4 font-display text-5xl md:text-6xl">Menú</h1>
      <nav aria-label="Categorías" className="mt-8 flex flex-wrap gap-3">
        {menu.map((c) => (
          <a key={c.slug} href={`#${c.slug}`} className="rounded-full border border-cream/20 px-4 py-2 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold">
            {c.name}
          </a>
        ))}
      </nav>

      {menu.map((cat) => (
        <section key={cat.slug} id={cat.slug} className="mt-16 scroll-mt-24">
          <h2 className="font-display text-3xl text-gold-soft">{cat.name}</h2>
          {cat.description && <p className="mt-1 text-sm text-muted">{cat.description}</p>}
          <ul className="mt-6 divide-y divide-cream/10">
            {cat.items.map((item) => (
              <li key={item.name} className="flex items-baseline justify-between gap-6 py-4">
                <div>
                  <p className="font-display text-xl">
                    {item.name}
                    {item.isSignature && <span className="ml-3 align-middle font-sans text-[10px] uppercase tracking-[0.25em] text-gold">De la casa</span>}
                  </p>
                  {item.description && <p className="mt-1 text-sm text-cream/65">{item.description}</p>}
                </div>
                {item.priceMxn != null && <span className="shrink-0 text-sm text-cream/80">{mxn.format(item.priceMxn)}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-16 text-sm text-muted">
        Menú de referencia. Precios y disponibilidad pueden variar.{" "}
        <a href={info.reservationUrl} target="_blank" rel="noopener noreferrer" className="text-gold underline-offset-4 hover:underline">
          Reserva tu mesa
        </a>
        .
      </p>
    </div>
  );
}
