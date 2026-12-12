"use client";

import { useState } from "react";
import type { TableShape, TableZone } from "@/db/schema";
import { assignTableAction, deleteTableAction, loadSuggestedLayoutAction, saveTableAction } from "@/lib/admin/table-actions";
import { SHAPES, ZONES, suggestedMinSeats } from "@/lib/tables";
import { TableIcon } from "./table-icon";
import { ActionMessage, useAdminAction } from "./use-admin-action";

type Table = { id: number; name: string; shape: TableShape; zone: TableZone; seats: number; minSeats: number; isActive: boolean };

/* ─────────── Formulario de mesa (nueva o editar) ─────────── */

export function TableForm({ table, nextName }: { table?: Table; nextName?: string }) {
  const { pending, message, run } = useAdminAction();
  const [formKey, setFormKey] = useState(0);
  const [shape, setShape] = useState<TableShape>(table?.shape ?? "round");
  const [seats, setSeats] = useState(table?.seats ?? 4);
  const [minSeats, setMinSeats] = useState(table?.minSeats ?? 1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const preset = SHAPES.find((x) => x.value === shape)!;

  function changeShape(value: TableShape) {
    setShape(value);
    if (!table) {
      // En una mesa nueva, sugerimos sillas y mínimo según el tipo.
      const p = SHAPES.find((x) => x.value === value)!;
      setSeats(p.seats);
      setMinSeats(suggestedMinSeats(p.seats));
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () =>
        saveTableAction(table?.id ?? null, {
          name: String(f.get("name") ?? ""),
          shape,
          zone: String(f.get("zone")) as TableZone,
          seats: String(seats),
          minSeats: String(minSeats),
          isActive: f.get("isActive") === "on",
        }),
      table ? "Mesa guardada" : "Mesa agregada",
      table
        ? undefined
        : () => {
            setFormKey((k) => k + 1);
            setShape("round");
            setSeats(4);
            setMinSeats(1);
          },
    );
  }

  const p = table ? `t-${table.id}` : "t-new";
  return (
    <form key={formKey} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_7rem_7rem]" aria-busy={pending}>
      <div>
        <label htmlFor={`${p}-name`} className="field-label">Nombre</label>
        <input id={`${p}-name`} name="name" defaultValue={table?.name ?? nextName} required maxLength={40} className="field-input" />
      </div>
      <div>
        <label htmlFor={`${p}-shape`} className="field-label">Tipo</label>
        <select id={`${p}-shape`} value={shape} onChange={(e) => changeShape(e.target.value as TableShape)} className="field-input">
          {SHAPES.map((x) => (
            <option key={x.value} value={x.value}>{x.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${p}-zone`} className="field-label">Zona</label>
        <select id={`${p}-zone`} name="zone" defaultValue={table?.zone ?? (shape === "bar" ? "barra" : "salon")} className="field-input">
          {ZONES.map((z) => (
            <option key={z.value} value={z.value}>{z.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${p}-seats`} className="field-label">Sillas</label>
        <input
          id={`${p}-seats`}
          type="number"
          min={1}
          max={30}
          required
          value={seats}
          list={`${p}-seat-options`}
          onChange={(e) => setSeats(Number(e.target.value))}
          className="field-input"
        />
        <datalist id={`${p}-seat-options`}>
          {preset.options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </div>
      <div>
        <label htmlFor={`${p}-min`} className="field-label">Mínimo</label>
        <input id={`${p}-min`} type="number" min={1} max={seats || 1} required value={minSeats} onChange={(e) => setMinSeats(Number(e.target.value))} className="field-input" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2 lg:col-span-5">
        <TableIcon shape={shape} seats={seats || 1} className="h-14 w-14 shrink-0" />
        <p className="text-sm text-muted">
          {preset.hint} Se reserva para grupos de {minSeats} a {seats} personas.
        </p>
        <label className="flex items-center gap-2 text-sm text-cream/80">
          <input type="checkbox" name="isActive" defaultChecked={table?.isActive ?? true} className="accent-[var(--gold)]" />
          Activa (se puede reservar)
        </label>
        <button type="submit" disabled={pending} className="btn-gold ml-auto !px-5 !py-2 text-xs disabled:opacity-60">
          {table ? "Guardar" : "Agregar mesa"}
        </button>
      </div>

      {table && (
        <div className="text-xs sm:col-span-2 lg:col-span-5">
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className="uppercase tracking-[0.2em] text-muted hover:text-red-200">
              Eliminar mesa
            </button>
          ) : (
            <span className="flex flex-wrap items-center gap-3">
              <span className="text-cream/80">Sus reservaciones se quedan, pero sin mesa asignada. ¿Seguro?</span>
              <button type="button" disabled={pending} onClick={() => run(() => deleteTableAction(table.id))} className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200">
                Sí, eliminar
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="uppercase tracking-[0.2em] text-muted">No</button>
            </span>
          )}
        </div>
      )}
      <div className="sm:col-span-2 lg:col-span-5"><ActionMessage message={message} /></div>
    </form>
  );
}

/* ─────────── Distribución sugerida ─────────── */

export function LoadLayoutButton() {
  const { pending, message, run } = useAdminAction();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={pending} onClick={() => run(() => loadSuggestedLayoutAction(), "Distribución cargada")} className="btn-gold !px-5 !py-2 text-xs disabled:opacity-60">
        Cargar distribución sugerida
      </button>
      <ActionMessage message={message} />
    </div>
  );
}

/* ─────────── Mesa de una reservación (agenda) ─────────── */

export function TableAssign({
  reservationId,
  tableId,
  partySize,
  tables,
}: {
  reservationId: number;
  tableId: number | null;
  partySize: number;
  tables: { id: number; name: string; seats: number }[];
}) {
  const { pending, message, run } = useAdminAction();
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label htmlFor={`mesa-${reservationId}`} className="uppercase tracking-[0.2em] text-muted">Mesa</label>
      <select
        id={`mesa-${reservationId}`}
        value={tableId ?? ""}
        disabled={pending}
        onChange={(e) => run(() => assignTableAction(reservationId, e.target.value ? Number(e.target.value) : null), "Mesa cambiada")}
        className="rounded-full border border-cream/20 bg-ink-soft px-3 py-1 text-cream"
      >
        <option value="">Sin mesa</option>
        {tables.map((t) => (
          <option key={t.id} value={t.id} disabled={t.seats < partySize}>
            {t.name} · {t.seats} sillas
          </option>
        ))}
      </select>
      <ActionMessage message={message} />
    </div>
  );
}
