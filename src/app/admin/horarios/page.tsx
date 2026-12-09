import { asc, gte } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BlockedDateForm, OpeningHoursForm, ReservationSettingsForm, UnblockButton } from "@/components/admin/schedule-admin";
import { db } from "@/db";
import * as s from "@/db/schema";
import { reservationSettingsSeed } from "@/db/seed-data";
import { weekOrder } from "@/lib/hours";
import { capitalize, formatLongDate, restaurantNow } from "@/lib/reservations/time";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Horarios · Administración" };

export default function AdminSchedulePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20">
      <Link href="/admin" className="text-xs uppercase tracking-[0.25em] text-muted hover:text-gold">← Panel</Link>
      <h1 className="mt-4 font-display text-5xl">Horarios y reservaciones</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <ScheduleAdmin />
      </Suspense>
    </div>
  );
}

async function ScheduleAdmin() {
  await requireAdmin();
  const today = restaurantNow().date;
  const [hours, blocked, settingsRows] = await Promise.all([
    db.select().from(s.openingHours),
    db.select().from(s.blockedDates).where(gte(s.blockedDates.date, today)).orderBy(asc(s.blockedDates.date)),
    db.select().from(s.reservationSettings).limit(1),
  ]);

  // Siempre mostramos los 7 días, aunque falte alguno en la BD.
  const days = weekOrder(
    [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const row = hours.find((h) => h.dayOfWeek === d);
      return {
        dayOfWeek: d,
        isClosed: row?.isClosed ?? true,
        opensAt: row?.opensAt?.slice(0, 5) ?? null,
        closesAt: row?.closesAt?.slice(0, 5) ?? null,
        note: row?.note ?? null,
      };
    }),
  );
  const settings = settingsRows[0] ?? reservationSettingsSeed;

  return (
    <div className="mt-10 space-y-12">
      <section className="rounded-2xl border border-cream/10 p-6">
        <h2 className="font-display text-3xl">Horario semanal</h2>
        <p className="mt-2 text-sm text-muted">Se usa en la página de inicio y para calcular los horarios disponibles al reservar.</p>
        <div className="mt-6">
          <OpeningHoursForm days={days} />
        </div>
      </section>

      <section className="rounded-2xl border border-cream/10 p-6">
        <h2 className="font-display text-3xl">Fechas bloqueadas</h2>
        <p className="mt-2 text-sm text-muted">
          Días sin reservaciones en línea (evento privado, festivo, mantenimiento). Las reservaciones que ya existan ese día no se cancelan solas:
          revísalas en <Link href="/admin/reservaciones" className="text-gold-soft underline">Reservaciones</Link>.
        </p>
        <div className="mt-6">
          <BlockedDateForm minDate={today} />
        </div>
        {blocked.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No hay fechas bloqueadas próximas.</p>
        ) : (
          <ul className="mt-6 divide-y divide-cream/10 border-t border-cream/10">
            {blocked.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <Link href={`/admin/reservaciones?fecha=${b.date}`} className="text-cream hover:text-gold">{capitalize(formatLongDate(b.date))}</Link>
                  <span className="ml-2 text-xs text-muted">{b.date}</span>
                  {b.reason && <span className="ml-3 text-sm text-cream/70">{b.reason}</span>}
                </span>
                <UnblockButton id={b.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-cream/10 p-6">
        <h2 className="font-display text-3xl">Reglas de reservación</h2>
        <p className="mt-2 text-sm text-muted">Valores iniciales supuestos: confírmalos con el restaurante.</p>
        <div className="mt-6">
          <ReservationSettingsForm settings={settings} />
        </div>
      </section>
    </div>
  );
}
