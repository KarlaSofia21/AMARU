import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ACTIVE_STATUSES } from "@/lib/reservations/labels";
import { restaurantNow } from "@/lib/reservations/time";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Administración" };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <p className="eyebrow">Panel</p>
      <h1 className="mt-4 font-display text-5xl">Administración</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <AdminContent />
      </Suspense>
    </div>
  );
}

const SECTIONS = [
  { href: "/admin/reservaciones", title: "Reservaciones", body: "Agenda del día: confirmar, marcar llegada, no asistió o cancelar." },
  { href: "/admin/menu", title: "Menú", body: "Categorías, platillos, precios y platillos insignia." },
  { href: "/admin/mesas", title: "Mesas", body: "Tipos de mesa, sillas y zonas. Las reservas se asignan por mesa." },
  { href: "/admin/horarios", title: "Horarios", body: "Horario semanal, fechas bloqueadas y reglas de reservación." },
  { href: "/admin/imagenes", title: "Imágenes", body: "Subir fotos, portada, galería y fotos de platillos." },
];

async function AdminContent() {
  const { user } = await requireAdmin();
  const today = restaurantNow().date;
  const [row] = await db
    .select({ count: sql<number>`count(*)::int`, covers: sql<number>`coalesce(sum(${s.reservations.partySize}), 0)::int` })
    .from(s.reservations)
    .where(and(eq(s.reservations.date, today), inArray(s.reservations.status, ACTIVE_STATUSES)));

  return (
    <div className="mt-10">
      <p className="text-cream/80">Hola, {user.name}.</p>
      <Link href="/admin/reservaciones" className="mt-6 inline-flex flex-wrap items-baseline gap-x-3 rounded-2xl border border-gold/40 px-6 py-4 hover:border-gold">
        <span className="eyebrow">Hoy</span>
        <span className="font-display text-3xl text-cream">{row?.count ?? 0}</span>
        <span className="text-sm text-muted">reservaciones · {row?.covers ?? 0} personas</span>
      </Link>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((sec) => (
          <li key={sec.href}>
            <Link href={sec.href} className="block h-full rounded-2xl border border-cream/15 p-6 transition hover:border-gold">
              <p className="font-display text-2xl text-gold-soft">{sec.title}</p>
              <p className="mt-2 text-sm text-muted">{sec.body}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
