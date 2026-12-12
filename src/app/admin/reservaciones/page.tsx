import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ReservationStatusControl } from "@/components/admin/reservation-status";
import { TableAssign } from "@/components/admin/tables-admin";
import { db } from "@/db";
import * as s from "@/db/schema";
import { formatTime } from "@/lib/hours";
import { ACTIVE_STATUSES, OCCASION_LABEL, STATUS_LABEL } from "@/lib/reservations/labels";
import { addDays, capitalize, formatLongDate, isIsoDate, restaurantNow } from "@/lib/reservations/time";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Reservaciones · Administración" };

const STATUS_STYLE: Record<s.ReservationStatus, string> = {
  pending: "bg-amber-900/60 text-amber-100",
  confirmed: "bg-emerald-900/70 text-emerald-100",
  completed: "bg-cream/10 text-cream/70",
  cancelled: "bg-ink text-muted line-through",
  no_show: "bg-red-950/70 text-red-200",
};

export default function AdminReservationsPage({ searchParams }: PageProps<"/admin/reservaciones">) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Link href="/admin" className="text-xs uppercase tracking-[0.25em] text-muted hover:text-gold">← Panel</Link>
      <h1 className="mt-4 font-display text-5xl">Reservaciones</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <Agenda searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Agenda({ searchParams }: Pick<PageProps<"/admin/reservaciones">, "searchParams">) {
  await requireAdmin();
  const { fecha } = await searchParams;
  const today = restaurantNow().date;
  const date = typeof fecha === "string" && isIsoDate(fecha) ? fecha : today;

  const [rows, upcoming, blocked, tables] = await Promise.all([
    db
      .select({
        id: s.reservations.id,
        code: s.reservations.code,
        time: s.reservations.time,
        partySize: s.reservations.partySize,
        tableId: s.reservations.tableId,
        status: s.reservations.status,
        occasion: s.reservations.occasion,
        specialRequest: s.reservations.specialRequest,
        contactName: s.reservations.contactName,
        contactPhone: s.reservations.contactPhone,
        email: s.user.email,
      })
      .from(s.reservations)
      .innerJoin(s.user, eq(s.reservations.userId, s.user.id))
      .where(eq(s.reservations.date, date))
      .orderBy(asc(s.reservations.time), asc(s.reservations.id)),
    db
      .select({
        date: s.reservations.date,
        count: sql<number>`count(*)::int`,
        covers: sql<number>`sum(${s.reservations.partySize})::int`,
      })
      .from(s.reservations)
      .where(
        and(
          gte(s.reservations.date, today),
          lte(s.reservations.date, addDays(today, 13)),
          inArray(s.reservations.status, ACTIVE_STATUSES),
        ),
      )
      .groupBy(s.reservations.date)
      .orderBy(asc(s.reservations.date)),
    db.select().from(s.blockedDates).where(eq(s.blockedDates.date, date)).limit(1),
    db
      .select({ id: s.restaurantTables.id, name: s.restaurantTables.name, seats: s.restaurantTables.seats, isActive: s.restaurantTables.isActive })
      .from(s.restaurantTables)
      .orderBy(asc(s.restaurantTables.sortOrder), asc(s.restaurantTables.id)),
  ]);

  const active = rows.filter((r) => (ACTIVE_STATUSES as readonly string[]).includes(r.status));
  const covers = active.reduce((sum, r) => sum + r.partySize, 0);

  return (
    <div className="mt-10">
      {/* Navegación por fecha (funciona sin JavaScript) */}
      <div className="flex flex-wrap items-end gap-3">
        <Link href={`/admin/reservaciones?fecha=${addDays(date, -1)}`} className="btn-ghost !px-4 !py-2 text-xs" aria-label="Día anterior">←</Link>
        <form action="/admin/reservaciones" className="flex items-end gap-3">
          <div>
            <label htmlFor="fecha" className="field-label">Fecha</label>
            <input id="fecha" name="fecha" type="date" defaultValue={date} className="field-input" />
          </div>
          <button type="submit" className="btn-gold !px-4 !py-2 text-xs">Ver</button>
        </form>
        <Link href={`/admin/reservaciones?fecha=${addDays(date, 1)}`} className="btn-ghost !px-4 !py-2 text-xs" aria-label="Día siguiente">→</Link>
        {date !== today && (
          <Link href="/admin/reservaciones" className="text-xs uppercase tracking-[0.2em] text-muted hover:text-gold">Hoy</Link>
        )}
      </div>

      {upcoming.length > 0 && (
        <div className="mt-6">
          <p className="field-label">Próximos 14 días</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-xs">
            {upcoming.map((u) => (
              <li key={u.date}>
                <Link
                  href={`/admin/reservaciones?fecha=${u.date}`}
                  className={`block rounded-full border px-3 py-1 ${u.date === date ? "border-gold bg-gold text-ink" : "border-cream/15 text-cream/80 hover:border-gold"}`}
                >
                  {formatLongDate(u.date).replace(/ de \w+$/, "")} · {u.count} res. · {u.covers} pers.
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-baseline justify-between gap-4 border-b border-cream/10 pb-4">
        <h2 className="font-display text-3xl">{capitalize(formatLongDate(date))}</h2>
        <p className="text-sm text-muted">
          {active.length} activas · {covers} personas
        </p>
      </div>

      {blocked[0] && (
        <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
          Fecha bloqueada para reservaciones en línea{blocked[0].reason ? `: ${blocked[0].reason}` : "."}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-muted">No hay reservaciones para este día.</p>
      ) : (
        <ul className="mt-6 divide-y divide-cream/10">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-4 py-5 md:grid-cols-[6rem_1fr_auto] md:items-start">
              <p className="font-display text-2xl text-gold-soft">{formatTime(r.time.slice(0, 5))}</p>
              <div>
                <p className="flex flex-wrap items-center gap-3">
                  <span className="text-lg text-cream">{r.contactName}</span>
                  <span className="text-sm text-cream/70">{r.partySize} {r.partySize === 1 ? "persona" : "personas"}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] ${STATUS_STYLE[r.status]}`}>
                    {STATUS_LABEL[r.status]}
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Código {r.code}
                  {r.contactPhone && <> · <a href={`tel:${r.contactPhone}`} className="hover:text-gold">{r.contactPhone}</a></>}
                  {" · "}
                  <a href={`mailto:${r.email}`} className="hover:text-gold">{r.email}</a>
                </p>
                {(r.occasion || r.specialRequest) && (
                  <p className="mt-2 text-sm text-cream/80">
                    {r.occasion && <span className="text-gold-soft">{OCCASION_LABEL[r.occasion]}. </span>}
                    {r.specialRequest}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-start gap-3 md:items-end">
                <ReservationStatusControl id={r.id} status={r.status} />
                {tables.length > 0 && (
                  <TableAssign
                    reservationId={r.id}
                    tableId={r.tableId}
                    partySize={r.partySize}
                    tables={tables.filter((t) => t.isActive || t.id === r.tableId)}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
