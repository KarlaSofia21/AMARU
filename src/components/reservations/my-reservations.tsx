import Link from "next/link";
import { formatTime } from "@/lib/hours";
import { ACTIVE_STATUSES, OCCASION_LABEL, STATUS_LABEL } from "@/lib/reservations/labels";
import { getUserReservations } from "@/lib/reservations/queries";
import { formatLongDate, restaurantNow, toMinutes } from "@/lib/reservations/time";
import { CancelReservationButton } from "./cancel-button";

export async function MyReservations({ userId }: { userId: string }) {
  const all = await getUserReservations(userId);
  const now = restaurantNow();
  const isFuture = (r: (typeof all)[number]) =>
    r.date > now.date || (r.date === now.date && toMinutes(r.time) > now.minutes);
  const isActive = (r: (typeof all)[number]) => (ACTIVE_STATUSES as readonly string[]).includes(r.status);

  const upcoming = all.filter((r) => isActive(r) && isFuture(r)).reverse(); // la más próxima primero
  const history = all.filter((r) => !(isActive(r) && isFuture(r))).slice(0, 10);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="text-xs uppercase tracking-[0.25em] text-cream/70">Próximas</h3>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No tienes reservaciones próximas.{" "}
            <Link href="/reservar" className="text-gold hover:underline">Reserva una mesa</Link>
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {upcoming.map((r) => (
              <li key={r.id} className="rounded-xl border border-gold/30 p-4">
                <p className="font-display text-xl capitalize">{formatLongDate(r.date)}</p>
                <p className="text-sm text-cream/80">
                  {formatTime(r.time)} · {r.partySize} {r.partySize === 1 ? "persona" : "personas"}
                  {r.occasion ? ` · ${OCCASION_LABEL[r.occasion]}` : ""}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {STATUS_LABEL[r.status]} · Código <span className="tracking-[0.2em] text-gold">{r.code}</span>
                </p>
                <CancelReservationButton id={r.id} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {history.length > 0 && (
        <div>
          <h3 className="text-xs uppercase tracking-[0.25em] text-cream/70">Historial</h3>
          <ul className="mt-3 divide-y divide-cream/10 text-sm">
            {history.map((r) => (
              <li key={r.id} className="flex justify-between gap-4 py-2 text-muted">
                <span className="capitalize">
                  {formatLongDate(r.date)} · {formatTime(r.time)}
                </span>
                <span>{STATUS_LABEL[r.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
