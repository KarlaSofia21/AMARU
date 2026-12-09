"use client";

import { useState } from "react";
import type { ReservationStatus } from "@/db/schema";
import { setReservationStatusAction } from "@/lib/admin/reservation-actions";
import { STATUS_LABEL } from "@/lib/reservations/labels";
import { ActionMessage, useAdminAction } from "./use-admin-action";

/** Acciones que tienen sentido desde cada estado. */
const NEXT: Record<ReservationStatus, ReservationStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "no_show", "cancelled"],
  completed: ["confirmed"],
  no_show: ["confirmed"],
  cancelled: ["confirmed"],
};

const ACTION_LABEL: Record<ReservationStatus, string> = {
  pending: "Marcar pendiente",
  confirmed: "Confirmar",
  completed: "Llegó",
  no_show: "No asistió",
  cancelled: "Cancelar",
};

export function ReservationStatusControl({ id, status }: { id: number; status: ReservationStatus }) {
  const { pending, message, run } = useAdminAction();
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (confirmCancel) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-cream/80">¿Cancelar esta reservación?</span>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setReservationStatusAction(id, "cancelled"), undefined, () => setConfirmCancel(false))}
          className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200"
        >
          Sí, cancelar
        </button>
        <button type="button" onClick={() => setConfirmCancel(false)} className="uppercase tracking-[0.2em] text-muted">
          No
        </button>
        <ActionMessage message={message} />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs" aria-busy={pending}>
      {NEXT[status].map((next) => (
        <button
          key={next}
          type="button"
          disabled={pending}
          title={`Cambiar a: ${STATUS_LABEL[next]}`}
          onClick={() => (next === "cancelled" ? setConfirmCancel(true) : run(() => setReservationStatusAction(id, next)))}
          className={`rounded-full border px-3 py-1 uppercase tracking-[0.15em] transition disabled:opacity-50 ${
            next === "cancelled" || next === "no_show"
              ? "border-cream/15 text-muted hover:border-red-400/40 hover:text-red-200"
              : "border-gold/40 text-gold-soft hover:bg-gold hover:text-ink"
          }`}
        >
          {ACTION_LABEL[next]}
        </button>
      ))}
      <ActionMessage message={message} />
    </div>
  );
}
