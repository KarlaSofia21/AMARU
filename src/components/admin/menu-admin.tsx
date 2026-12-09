"use client";

import { useState } from "react";
import {
  deleteCategoryAction,
  deleteMenuItemAction,
  moveCategoryAction,
  moveMenuItemAction,
  saveCategoryAction,
  saveMenuItemAction,
} from "@/lib/admin/menu-actions";
import { ActionMessage, useAdminAction } from "./use-admin-action";

type Category = { id: number; name: string; description: string | null; section: "food" | "drinks" };
type Item = {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  priceMxn: number | null;
  isSignature: boolean;
  isAvailable: boolean;
};

const SMALL_BTN = "rounded-full border border-cream/20 px-3 py-1 text-xs disabled:opacity-30";

/* ─────────── Categoría ─────────── */

export function CategoryForm({ category }: { category?: Category }) {
  const { pending, message, run } = useAdminAction();
  const [formKey, setFormKey] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () =>
        saveCategoryAction(category?.id ?? null, {
          name: String(f.get("name") ?? ""),
          description: String(f.get("description") ?? ""),
          section: f.get("section") === "drinks" ? "drinks" : "food",
        }),
      category ? "Categoría guardada" : "Categoría creada",
      category ? undefined : () => setFormKey((k) => k + 1), // limpia el formulario de "nueva"
    );
  }

  const p = category ? `cat-${category.id}` : "cat-new";
  return (
    <form key={formKey} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-[1fr_10rem_auto] md:items-end" aria-busy={pending}>
      <div>
        <label htmlFor={`${p}-name`} className="field-label">Nombre de la categoría</label>
        <input id={`${p}-name`} name="name" defaultValue={category?.name} required minLength={2} maxLength={80} className="field-input" placeholder="Entradas" />
      </div>
      <div>
        <label htmlFor={`${p}-section`} className="field-label">Sección</label>
        <select id={`${p}-section`} name="section" defaultValue={category?.section ?? "food"} className="field-input">
          <option value="food">Cocina</option>
          <option value="drinks">Bebidas</option>
        </select>
      </div>
      <button type="submit" disabled={pending} className="btn-gold !px-5 !py-3 text-xs disabled:opacity-60">
        {category ? "Guardar" : "Crear categoría"}
      </button>
      <div className="md:col-span-3">
        <label htmlFor={`${p}-desc`} className="field-label">Descripción (opcional)</label>
        <input id={`${p}-desc`} name="description" defaultValue={category?.description ?? ""} maxLength={300} className="field-input" />
      </div>
      <div className="md:col-span-3">
        <ActionMessage message={message} />
      </div>
    </form>
  );
}

export function CategoryToolbar({ id, name, itemCount, isFirst, isLast }: { id: number; name: string; itemCount: number; isFirst: boolean; isLast: boolean }) {
  const { pending, message, run } = useAdminAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-label={`Subir ${name}`} disabled={pending || isFirst} onClick={() => run(() => moveCategoryAction(id, -1))} className={SMALL_BTN}>↑</button>
      <button type="button" aria-label={`Bajar ${name}`} disabled={pending || isLast} onClick={() => run(() => moveCategoryAction(id, 1))} className={SMALL_BTN}>↓</button>
      {!confirm ? (
        <button type="button" onClick={() => setConfirm(true)} className="ml-2 text-xs uppercase tracking-[0.2em] text-muted hover:text-red-200">Eliminar</button>
      ) : (
        <span className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-cream/80">Se borran también sus {itemCount} platillos. ¿Seguro?</span>
          <button type="button" disabled={pending} onClick={() => run(() => deleteCategoryAction(id))} className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200">Sí, eliminar</button>
          <button type="button" onClick={() => setConfirm(false)} className="uppercase tracking-[0.2em] text-muted">No</button>
        </span>
      )}
      <ActionMessage message={message} />
    </div>
  );
}

/* ─────────── Platillo ─────────── */

export function MenuItemForm({
  item,
  categories,
  categoryId,
}: {
  item?: Item;
  categories: { id: number; name: string }[];
  categoryId: number;
}) {
  const { pending, message, run } = useAdminAction();
  const [formKey, setFormKey] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(
      () =>
        saveMenuItemAction(item?.id ?? null, {
          categoryId: String(f.get("categoryId") ?? ""),
          name: String(f.get("name") ?? ""),
          description: String(f.get("description") ?? ""),
          priceMxn: String(f.get("priceMxn") ?? ""),
          isSignature: f.get("isSignature") === "on",
          isAvailable: f.get("isAvailable") === "on",
        }),
      item ? "Platillo guardado" : "Platillo agregado",
      item ? undefined : () => setFormKey((k) => k + 1),
    );
  }

  const p = item ? `item-${item.id}` : `item-new-${categoryId}`;
  return (
    <form key={formKey} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-[1fr_9rem_12rem]" aria-busy={pending}>
      <div>
        <label htmlFor={`${p}-name`} className="field-label">Nombre</label>
        <input id={`${p}-name`} name="name" defaultValue={item?.name} required minLength={2} maxLength={120} className="field-input" />
      </div>
      <div>
        <label htmlFor={`${p}-price`} className="field-label">Precio (MXN)</label>
        <input id={`${p}-price`} name="priceMxn" type="number" min={0} step={1} inputMode="numeric" defaultValue={item?.priceMxn ?? ""} placeholder="En sitio" className="field-input" />
      </div>
      <div>
        <label htmlFor={`${p}-cat`} className="field-label">Categoría</label>
        <select id={`${p}-cat`} name="categoryId" defaultValue={item?.categoryId ?? categoryId} className="field-input">
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="md:col-span-3">
        <label htmlFor={`${p}-desc`} className="field-label">Descripción (opcional)</label>
        <textarea id={`${p}-desc`} name="description" defaultValue={item?.description ?? ""} maxLength={500} rows={2} className="field-input" />
      </div>
      <div className="flex flex-wrap items-center gap-6 text-sm text-cream/80 md:col-span-3">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isAvailable" defaultChecked={item?.isAvailable ?? true} className="accent-[var(--gold)]" />
          Disponible (se muestra en el menú)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isSignature" defaultChecked={item?.isSignature ?? false} className="accent-[var(--gold)]" />
          Platillo insignia (aparece en la página de inicio)
        </label>
        <button type="submit" disabled={pending} className="btn-gold ml-auto !px-5 !py-2 text-xs disabled:opacity-60">
          {item ? "Guardar" : "Agregar platillo"}
        </button>
      </div>
      <div className="md:col-span-3">
        <ActionMessage message={message} />
      </div>
    </form>
  );
}

export function MenuItemToolbar({ id, isFirst, isLast }: { id: number; isFirst: boolean; isLast: boolean }) {
  const { pending, message, run } = useAdminAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-label="Subir platillo" disabled={pending || isFirst} onClick={() => run(() => moveMenuItemAction(id, -1))} className={SMALL_BTN}>↑</button>
      <button type="button" aria-label="Bajar platillo" disabled={pending || isLast} onClick={() => run(() => moveMenuItemAction(id, 1))} className={SMALL_BTN}>↓</button>
      {!confirm ? (
        <button type="button" onClick={() => setConfirm(true)} className="ml-2 text-xs uppercase tracking-[0.2em] text-muted hover:text-red-200">Eliminar</button>
      ) : (
        <span className="flex items-center gap-2 text-xs">
          <button type="button" disabled={pending} onClick={() => run(() => deleteMenuItemAction(id))} className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200">Sí, eliminar</button>
          <button type="button" onClick={() => setConfirm(false)} className="uppercase tracking-[0.2em] text-muted">No</button>
        </span>
      )}
      <ActionMessage message={message} />
    </div>
  );
}
