import Link from "next/link";
import { CloudImage } from "@/components/media/cloud-image";
import type { MenuEntry } from "@/lib/data";

export function SignatureDishes({ items }: { items: MenuEntry[] }) {
  return (
    <section className="bg-ink-soft">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">De la casa</p>
            <h2 className="mt-4 font-display text-4xl md:text-5xl">Platillos insignia</h2>
          </div>
          <Link href="/menu" className="btn-ghost">
            Menú completo
          </Link>
        </div>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((dish) => (
            <li key={dish.name} className="overflow-hidden rounded-2xl border border-cream/10">
              <div className="relative aspect-[4/3]">
                <CloudImage publicId={dish.imagePublicId} alt={dish.name} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl">{dish.name}</h3>
                {dish.description && <p className="mt-2 text-sm text-cream/70">{dish.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
