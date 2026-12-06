"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelReservationAction } from "@/lib/reservations/actions";

export function CancelReservationButton({ id }: { id: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="mt-3 text-xs uppercase tracking-[0.2em] text-muted hover:text-gold">
        Cancelar reservación
      </button>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
      <span className="text-cream/80">¿Seguro?</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await cancelReservationAction(id);
            if (!res.ok) return setError(res.message ?? "No se pudo cancelar.");
            router.refresh();
          })
        }
        className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200 hover:bg-red-950/40"
      >
        {pending ? "Cancelando…" : "Sí, cancelar"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="uppercase tracking-[0.2em] text-muted hover:text-cream">
        No
      </button>
      {error && <span role="alert" className="w-full text-red-200">{error}</span>}
    </div>
  );
}
