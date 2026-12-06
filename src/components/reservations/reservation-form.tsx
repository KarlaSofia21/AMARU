"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { FormError } from "@/components/auth/auth-card";
import { useSession } from "@/lib/auth-client";
import { createReservationAction, getAvailabilityAction, type ReservationInput } from "@/lib/reservations/actions";
import type { AvailabilityResult } from "@/lib/reservations/availability";
import { OCCASION_LABEL } from "@/lib/reservations/labels";
import { addDays, formatLongDate, isIsoDate, restaurantNow } from "@/lib/reservations/time";
import { formatTime } from "@/lib/hours";

const subscribeNoop = () => () => {};

type Props = { maxPartySize: number; maxDaysAhead: number; phone: string | null };

export function ReservationForm({ maxPartySize, maxDaysAhead, phone: restaurantPhone }: Props) {
  const { data: session, isPending: sessionLoading } = useSession();
  const today = useSyncExternalStore(subscribeNoop, () => restaurantNow().date, () => null);
  const [date, setDate] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [time, setTime] = useState<string | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [loadingSlots, startLoading] = useTransition();
  const [submitting, startSubmit] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string } | null>(null);

  function loadSlots(nextDate: string, nextParty: number) {
    setTime(null);
    setError(null);
    // Mientras se escribe el año, el campo manda fechas como "0002-12-21": no consultamos hasta que sea válida.
    if (!nextDate || !isIsoDate(nextDate)) return setAvailability(null);
    startLoading(async () => setAvailability(await getAvailabilityAction(nextDate, nextParty)));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!time) return;
    const form = new FormData(e.currentTarget);
    setError(null);
    startSubmit(async () => {
      const res = await createReservationAction({
        date,
        time,
        partySize,
        phone: String(form.get("phone") ?? ""),
        occasion: String(form.get("occasion") ?? "") as ReservationInput["occasion"],
        specialRequest: String(form.get("specialRequest") ?? ""),
      });
      if (res.ok) setDone({ code: res.code });
      else {
        // Si el horario se llenó, refrescamos la disponibilidad.
        if (res.slotsChanged) loadSlots(date, partySize);
        setError(res.message);
      }
    });
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-gold/40 bg-ink-soft p-8" role="status">
        <p className="eyebrow">Reservación confirmada</p>
        <p className="mt-4 font-display text-4xl">¡Te esperamos!</p>
        <p className="mt-4 text-cream/80">
          <span className="capitalize">{formatLongDate(date)}</span> · {formatTime(time!)} · {partySize}{" "}
          {partySize === 1 ? "persona" : "personas"}
        </p>
        <p className="mt-2 text-sm text-muted">
          Código de reservación: <span className="font-sans tracking-[0.3em] text-gold">{done.code}</span>
        </p>
        <Link href="/perfil" className="btn-ghost mt-8">
          Ver mis reservaciones
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-10">
      {/* Paso 1: fecha y personas */}
      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="sr-only">Fecha y personas</legend>
        <div>
          <label htmlFor="date" className="field-label">Fecha</label>
          <input
            id="date"
            type="date"
            required
            value={date}
            min={today ?? undefined}
            max={today ? addDays(today, maxDaysAhead) : undefined}
            onChange={(e) => {
              setDate(e.target.value);
              loadSlots(e.target.value, partySize);
            }}
            className="field-input [color-scheme:dark]"
          />
        </div>
        <div>
          <label htmlFor="partySize" className="field-label">Personas</label>
          <select
            id="partySize"
            value={partySize}
            onChange={(e) => {
              setPartySize(Number(e.target.value));
              loadSlots(date, Number(e.target.value));
            }}
            className="field-input"
          >
            {Array.from({ length: maxPartySize }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "persona" : "personas"}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted">
            ¿Más de {maxPartySize}? Llámanos{restaurantPhone ? ` al ${restaurantPhone}` : ""}.
          </p>
        </div>
      </fieldset>

      {/* Paso 2: horario */}
      <fieldset aria-busy={loadingSlots}>
        <legend className="field-label">Horario</legend>
        {!date || !isIsoDate(date) ? (
          <p className="text-sm text-muted">Elige una fecha para ver los horarios.</p>
        ) : loadingSlots || !availability ? (
          <p className="text-sm text-muted">Buscando horarios…</p>
        ) : !availability.ok ? (
          <p className="text-sm text-cream/80">{availability.message}</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {availability.slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                aria-pressed={time === slot.time}
                onClick={() => setTime(slot.time)}
                className={`rounded-lg border px-2 py-3 text-sm transition ${
                  time === slot.time
                    ? "border-gold bg-gold text-ink"
                    : slot.available
                      ? "border-cream/20 hover:border-gold hover:text-gold"
                      : "cursor-not-allowed border-cream/5 text-muted/40 line-through"
                }`}
              >
                {formatTime(slot.time)}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      {/* Paso 3: datos y confirmación */}
      {time && (
        <fieldset className="flex flex-col gap-6 border-t border-cream/10 pt-10">
          <legend className="sr-only">Tus datos</legend>
          {sessionLoading ? null : !session ? (
            <div className="rounded-2xl border border-cream/10 p-6">
              <p className="text-cream/80">Para confirmar tu reservación necesitas una cuenta.</p>
              <div className="mt-4 flex flex-wrap gap-4">
                <Link href="/login?from=/reservar" className="btn-gold">Iniciar sesión</Link>
                <Link href="/registro" className="btn-ghost">Crear cuenta</Link>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted">
                Reservando como <span className="text-cream">{session.user.name}</span>
              </p>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className="field-label">Teléfono de contacto</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    pattern="[0-9+ ()-]{10,20}"
                    defaultValue={session.user.phone ?? ""}
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="occasion" className="field-label">Ocasión (opcional)</label>
                  <select id="occasion" name="occasion" defaultValue="" className="field-input">
                    <option value="">Ninguna</option>
                    {Object.entries(OCCASION_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="specialRequest" className="field-label">Solicitud especial (opcional)</label>
                <textarea id="specialRequest" name="specialRequest" maxLength={500} rows={3} className="field-input" />
              </div>
              <FormError message={error} />
              <button type="submit" disabled={submitting} className="btn-gold self-start disabled:opacity-60">
                {submitting ? "Confirmando…" : `Confirmar · ${formatTime(time)}`}
              </button>
            </>
          )}
        </fieldset>
      )}
      {!time && <FormError message={error} />}
    </form>
  );
}
