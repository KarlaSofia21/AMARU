import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryForm, CategoryToolbar, MenuItemForm, MenuItemToolbar } from "@/components/admin/menu-admin";
import { db } from "@/db";
import * as s from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Menú · Administración" };

const PRICE = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default function AdminMenuPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20">
      <Link href="/admin" className="text-xs uppercase tracking-[0.25em] text-muted hover:text-gold">← Panel</Link>
      <h1 className="mt-4 font-display text-5xl">Menú</h1>
      <p className="mt-4 max-w-2xl text-sm text-cream/70">
        Los cambios se ven en el sitio al momento. Deja el precio vacío para mostrar &ldquo;precio en sitio&rdquo; mientras no
        tengas el menú oficial. Las fotos de los platillos se asignan en <Link href="/admin/imagenes" className="text-gold-soft underline">Imágenes</Link>.
      </p>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <MenuAdmin />
      </Suspense>
    </div>
  );
}

async function MenuAdmin() {
  await requireAdmin();
  const [categories, items] = await Promise.all([
    db.select().from(s.menuCategories).orderBy(asc(s.menuCategories.sortOrder), asc(s.menuCategories.id)),
    db.select().from(s.menuItems).orderBy(asc(s.menuItems.sortOrder), asc(s.menuItems.id)),
  ]);
  const options = categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="mt-10 space-y-12">
      <section className="rounded-2xl border border-gold/30 p-6">
        <h2 className="font-display text-2xl text-gold-soft">Nueva categoría</h2>
        <div className="mt-4">
          <CategoryForm />
        </div>
      </section>

      {categories.length === 0 && <p className="text-sm text-muted">Todavía no hay categorías.</p>}

      {categories.map((cat, ci) => {
        const catItems = items.filter((i) => i.categoryId === cat.id);
        return (
          <section key={cat.id} className="rounded-2xl border border-cream/10 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-3xl">
                {cat.name}{" "}
                <span className="align-middle font-sans text-xs uppercase tracking-[0.2em] text-muted">
                  {cat.section === "drinks" ? "Bebidas" : "Cocina"} · {catItems.length} platillos
                </span>
              </h2>
              <CategoryToolbar id={cat.id} name={cat.name} itemCount={catItems.length} isFirst={ci === 0} isLast={ci === categories.length - 1} />
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer text-xs uppercase tracking-[0.2em] text-muted hover:text-gold">Editar categoría</summary>
              <div className="mt-4">
                <CategoryForm category={cat} />
              </div>
            </details>

            <ul className="mt-6 divide-y divide-cream/10 border-t border-cream/10">
              {catItems.map((item, ii) => (
                <li key={item.id} className="py-4">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="text-cream">{item.name}</span>
                      <span className="text-sm text-gold-soft">{item.priceMxn === null ? "Precio en sitio" : PRICE.format(item.priceMxn)}</span>
                      {item.isSignature && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-gold-soft">Insignia</span>}
                      {!item.isAvailable && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">Oculto</span>}
                      <span className="ml-auto text-xs uppercase tracking-[0.2em] text-muted">Editar</span>
                    </summary>
                    <div className="mt-4 space-y-4 rounded-xl bg-cream/[0.03] p-4">
                      <MenuItemForm item={item} categories={options} categoryId={cat.id} />
                      <MenuItemToolbar id={item.id} isFirst={ii === 0} isLast={ii === catItems.length - 1} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>

            <details className="mt-4">
              <summary className="cursor-pointer text-xs uppercase tracking-[0.2em] text-gold-soft hover:text-gold">+ Agregar platillo</summary>
              <div className="mt-4 rounded-xl bg-cream/[0.03] p-4">
                <MenuItemForm categories={options} categoryId={cat.id} />
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}
