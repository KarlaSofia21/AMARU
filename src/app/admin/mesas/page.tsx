import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableIcon } from "@/components/admin/table-icon";
import { LoadLayoutButton, TableForm } from "@/components/admin/tables-admin";
import { db } from "@/db";
import * as s from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { SHAPE_LABEL, ZONES } from "@/lib/tables";

export const metadata: Metadata = { title: "Mesas · Administración" };

export default function AdminTablesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Link href="/admin" className="text-xs uppercase tracking-[0.25em] text-muted hover:text-gold">← Panel</Link>
      <h1 className="mt-4 font-display text-5xl">Mesas</h1>
      <p className="mt-4 max-w-2xl text-sm text-cream/70">
        Las reservaciones en línea se asignan solas a la mesa libre más chica donde quepa el grupo, durante el tiempo
        que dura una mesa. Desactiva una mesa si está en mantenimiento o reservada para algo especial.
      </p>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <TablesAdmin />
      </Suspense>
    </div>
  );
}

async function TablesAdmin() {
  await requireAdmin();
  const tables = await db.select().from(s.restaurantTables).orderBy(asc(s.restaurantTables.sortOrder), asc(s.restaurantTables.id));
  const active = tables.filter((t) => t.isActive);
  const seats = active.reduce((sum, t) => sum + t.seats, 0);
  const biggest = active.reduce((max, t) => Math.max(max, t.seats), 0);
  const nextName = `Mesa ${tables.filter((t) => t.name.startsWith("Mesa ")).length + 1}`;

  return (
    <div className="mt-10 space-y-12">
      {tables.length === 0 ? (
        <section className="rounded-2xl border border-gold/40 p-6">
          <h2 className="font-display text-2xl text-gold-soft">Todavía no hay mesas</h2>
          <p className="mt-2 max-w-2xl text-sm text-cream/70">
            Mientras no haya mesas, las reservaciones usan el cupo general de personas (en Horarios). Puedes empezar con
            una distribución típica de speakeasy (redondas, cuadradas, booths, barra y un privado, unos 70 lugares) y
            luego ajustarla, o agregar tus mesas una por una abajo.
          </p>
          <div className="mt-6">
            <LoadLayoutButton />
          </div>
        </section>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-3">
          {[
            ["Mesas activas", `${active.length} de ${tables.length}`],
            ["Sillas disponibles", String(seats)],
            ["Grupo más grande en línea", `${biggest} personas`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-cream/10 p-5">
              <dt className="text-xs uppercase tracking-[0.2em] text-muted">{label}</dt>
              <dd className="mt-2 font-display text-3xl text-cream">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="rounded-2xl border border-gold/30 p-6">
        <h2 className="font-display text-2xl text-gold-soft">Agregar mesa</h2>
        <div className="mt-4">
          <TableForm nextName={nextName} />
        </div>
      </section>

      {ZONES.map((zone) => {
        const inZone = tables.filter((t) => t.zone === zone.value);
        if (inZone.length === 0) return null;
        return (
          <section key={zone.value}>
            <h2 className="font-display text-3xl">
              {zone.label}{" "}
              <span className="align-middle font-sans text-xs uppercase tracking-[0.2em] text-muted">
                {inZone.length} {inZone.length === 1 ? "mesa" : "mesas"} · {inZone.filter((t) => t.isActive).reduce((sum, t) => sum + t.seats, 0)} sillas
              </span>
            </h2>
            <ul className="mt-4 divide-y divide-cream/10 rounded-2xl border border-cream/10">
              {inZone.map((t) => (
                <li key={t.id} className="p-4">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-4">
                      <TableIcon shape={t.shape} seats={t.seats} className={`h-12 w-12 ${t.isActive ? "" : "opacity-30"}`} />
                      <span className="text-lg text-cream">{t.name}</span>
                      <span className="text-sm text-cream/70">
                        {SHAPE_LABEL[t.shape]} · {t.seats} sillas · grupos de {t.minSeats} a {t.seats}
                      </span>
                      {!t.isActive && (
                        <span className="rounded-full bg-ink-soft px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">Inactiva</span>
                      )}
                      <span className="ml-auto text-xs uppercase tracking-[0.2em] text-muted">Editar</span>
                    </summary>
                    <div className="mt-4 rounded-xl bg-cream/[0.03] p-4">
                      <TableForm table={t} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
