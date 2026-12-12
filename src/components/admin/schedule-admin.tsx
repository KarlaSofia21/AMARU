"use client";

import { useState } from "react";
import {
  addBlockedDateAction,
  removeBlockedDateAction,
  saveOpeningHoursAction,
  saveReservationSettingsAction,
} from "@/lib/admin/schedule-actions";
import { dayName } from "@/lib/hours";
import { ActionMessage, useAdminAction } from "./use-admin-action";

type Day = { dayOfWeek: number; isClosed: boolean; opensAt: string | null; closesAt: string | null; note: string | null };

/* ─────────── Horario semanal ─────────── */

export function OpeningHoursForm({ days }: { days: Day[] }) {
  const { pending, message, run } = useAdminAction();
  const [closed, setClosed] = useState(() => Object.fromEntries(days.map((d) => [d.dayOfWeek, d.isClosed])));

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const week = days.map(({ dayOfWeek: d }) => ({
      dayOfWeek: d,
      isClosed: closed[d] ?? false,
      opensAt: String(f.get(`opens-${d}`) ?? "") || null,
      closesAt: String(f.get(`closes-${d}`) ?? "") || null,
      note: String(f.get(`note-${d}`) ?? ""),
    }));
    run(() => saveOpeningHoursAction(week), "Horario guardado");
  }

  return (
    <form onSubmit={onSubmit} aria-busy={pending}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.2em] text-muted">
              <th className="py-2 pr-4 font-normal">Día</th>
              <th className="py-2 pr-4 font-normal">Cerrado</th>
              <th className="py-2 pr-4 font-normal">Abre</th>
              <th className="py-2 pr-4 font-normal">Cierra</th>
              <th className="py-2 font-normal">Nota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream/10">
            {days.map((d) => {
              const isClosed = closed[d.dayOfWeek] ?? false;
              return (
                <tr key={d.dayOfWeek}>
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-cream">{dayName(d.dayOfWeek)}</th>
                  <td className="py-3 pr-4">
                    <input
                      type="checkbox"
                      aria-label={`${dayName(d.dayOfWeek)} cerrado`}
                      checked={isClosed}
                      onChange={(e) => setClosed((c) => ({ ...c, [d.dayOfWeek]: e.target.checked }))}
                      className="accent-[var(--gold)]"
                    />
                  </td>
                  <td className="py-3 pr-4">
                    <input type="time" name={`opens-${d.dayOfWeek}`} aria-label={`${dayName(d.dayOfWeek)} abre`} defaultValue={d.opensAt ?? ""} disabled={isClosed} className="field-input disabled:opacity-30" />
                  </td>
                  <td className="py-3 pr-4">
                    <input type="time" name={`closes-${d.dayOfWeek}`} aria-label={`${dayName(d.dayOfWeek)} cierra`} defaultValue={d.closesAt ?? ""} disabled={isClosed} className="field-input disabled:opacity-30" />
                  </td>
                  <td className="py-3">
                    <input name={`note-${d.dayOfWeek}`} aria-label={`${dayName(d.dayOfWeek)} nota`} defaultValue={d.note ?? ""} maxLength={160} placeholder="Opcional" className="field-input" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Si cierra después de medianoche, pon la hora tal cual (p. ej. abre 17:00, cierra 01:00).</p>
      <div className="mt-4 flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn-gold !px-5 !py-2 text-xs disabled:opacity-60">Guardar horario</button>
        <ActionMessage message={message} />
      </div>
    </form>
  );
}

/* ─────────── Fechas bloqueadas ─────────── */

export function BlockedDateForm({ minDate }: { minDate: string }) {
  const { pending, message, run } = useAdminAction();
  const [formKey, setFormKey] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () => addBlockedDateAction({ date: String(f.get("date") ?? ""), reason: String(f.get("reason") ?? "") }),
      "Fecha bloqueada",
      () => setFormKey((k) => k + 1),
    );
  }

  return (
    <form key={formKey} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-[12rem_1fr_auto] md:items-end" aria-busy={pending}>
      <div>
        <label htmlFor="blocked-date" className="field-label">Fecha</label>
        <input id="blocked-date" name="date" type="date" min={minDate} required className="field-input" />
      </div>
      <div>
        <label htmlFor="blocked-reason" className="field-label">Motivo (se le muestra al cliente)</label>
        <input id="blocked-reason" name="reason" maxLength={160} placeholder="Evento privado" className="field-input" />
      </div>
      <button type="submit" disabled={pending} className="btn-gold !px-5 !py-3 text-xs disabled:opacity-60">Bloquear</button>
      <div className="md:col-span-3"><ActionMessage message={message} /></div>
    </form>
  );
}

export function UnblockButton({ id }: { id: number }) {
  const { pending, message, run } = useAdminAction();
  return (
    <span className="flex items-center gap-3">
      <button type="button" disabled={pending} onClick={() => run(() => removeBlockedDateAction(id))} className="text-xs uppercase tracking-[0.2em] text-muted hover:text-gold disabled:opacity-50">
        Desbloquear
      </button>
      <ActionMessage message={message} />
    </span>
  );
}

/* ─────────── Reglas de reservación ─────────── */

type Settings = {
  slotMinutes: number;
  seatingMinutes: number;
  maxCovers: number;
  maxPartySize: number;
  minAdvanceMinutes: number;
  maxDaysAhead: number;
  lastSeatingBeforeCloseMinutes: number;
  maxActivePerUser: number;
};

const FIELDS: { name: Exclude<keyof Settings, "slotMinutes">; label: string; help: string; min: number; max: number }[] = [
  { name: "maxCovers", label: "Cupo del salón (personas)", help: "Solo se usa mientras no haya mesas registradas.", min: 1, max: 1000 },
  { name: "seatingMinutes", label: "Duración de una mesa (min)", help: "Cuánto tiempo ocupa la mesa una reservación.", min: 30, max: 360 },
  { name: "maxPartySize", label: "Máx. personas por reservación", help: "Grupos más grandes deben llamar.", min: 1, max: 100 },
  { name: "minAdvanceMinutes", label: "Anticipación mínima (min)", help: "Con cuánto tiempo antes se puede reservar.", min: 0, max: 10080 },
  { name: "maxDaysAhead", label: "Días hacia adelante", help: "Hasta cuántos días en el futuro.", min: 1, max: 365 },
  { name: "lastSeatingBeforeCloseMinutes", label: "Última llegada antes del cierre (min)", help: "P. ej. 90 = hora y media antes de cerrar.", min: 0, max: 360 },
  { name: "maxActivePerUser", label: "Reservaciones activas por cliente", help: "Evita que una persona aparte muchas mesas.", min: 1, max: 20 },
];

export function ReservationSettingsForm({ settings }: { settings: Settings }) {
  const { pending, message, run } = useAdminAction();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const value = (k: keyof Settings) => String(f.get(k) ?? "");
    run(
      () =>
        saveReservationSettingsAction({
          slotMinutes: value("slotMinutes"),
          seatingMinutes: value("seatingMinutes"),
          maxCovers: value("maxCovers"),
          maxPartySize: value("maxPartySize"),
          minAdvanceMinutes: value("minAdvanceMinutes"),
          maxDaysAhead: value("maxDaysAhead"),
          lastSeatingBeforeCloseMinutes: value("lastSeatingBeforeCloseMinutes"),
          maxActivePerUser: value("maxActivePerUser"),
        }),
      "Reglas guardadas",
    );
  }

  return (
    <form onSubmit={onSubmit} aria-busy={pending}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="slotMinutes" className="field-label">Horarios cada…</label>
          <select id="slotMinutes" name="slotMinutes" defaultValue={settings.slotMinutes} className="field-input">
            <option value={15}>15 minutos</option>
            <option value={30}>30 minutos</option>
            <option value={60}>60 minutos</option>
          </select>
          <p className="mt-1 text-xs text-muted">Cada cuánto se ofrece una hora de llegada.</p>
        </div>
        {FIELDS.map((fd) => (
          <div key={fd.name}>
            <label htmlFor={fd.name} className="field-label">{fd.label}</label>
            <input id={fd.name} name={fd.name} type="number" min={fd.min} max={fd.max} step={1} required defaultValue={settings[fd.name]} className="field-input" />
            <p className="mt-1 text-xs text-muted">{fd.help}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn-gold !px-5 !py-2 text-xs disabled:opacity-60">Guardar reglas</button>
        <ActionMessage message={message} />
      </div>
    </form>
  );
}
