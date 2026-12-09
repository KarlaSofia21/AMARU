"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CloudImage } from "@/components/media/cloud-image";
import {
  deleteGalleryImageAction,
  moveGalleryImageAction,
  setHeroImageAction,
  updateGalleryImageAction,
} from "@/lib/admin/image-actions";

type Item = {
  id: number;
  publicId: string;
  alt: string;
  credit: string | null;
  isPermissionCleared: boolean;
  width: number | null;
  height: number | null;
};

/** Menos de esto en el lado mayor se nota pixelado en pantallas grandes. */
const MIN_GOOD_SIZE = 1200;
type Props = {
  item: Item;
  isHero: boolean;
  menuItemId: number | null;
  menuOptions: { id: number; label: string }[];
  isFirst: boolean;
  isLast: boolean;
};

export function GalleryAdminItem({ item, isHero, menuItemId, menuOptions, isFirst, isLast }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function run(action: () => Promise<{ ok: boolean; message?: string }>, okText?: string) {
    setMessage(null);
    start(async () => {
      const res = await action();
      if (!res.ok) setMessage({ kind: "error", text: res.message ?? "Algo salió mal." });
      else if (okText) setMessage({ kind: "ok", text: okText });
      router.refresh();
    });
  }

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const menu = String(f.get("menuItemId") ?? "");
    run(
      () =>
        updateGalleryImageAction(item.id, {
          alt: String(f.get("alt") ?? ""),
          credit: String(f.get("credit") ?? ""),
          isPermissionCleared: f.get("cleared") === "on",
          menuItemId: menu ? Number(menu) : null,
        }),
      "Guardado",
    );
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-cream/10 bg-ink">
      <div className="relative aspect-[4/3]">
        <CloudImage publicId={item.publicId} alt={item.alt} sizes="(min-width: 1024px) 33vw, 100vw" />
        <div className="absolute left-3 top-3 flex gap-2 text-[10px] uppercase tracking-[0.2em]">
          {isHero && <span className="rounded-full bg-gold px-2 py-1 text-ink">Portada</span>}
          <span
            className={`rounded-full px-2 py-1 ${item.isPermissionCleared ? "bg-emerald-900/80 text-emerald-100" : "bg-ink/80 text-cream/80"}`}
          >
            {item.isPermissionCleared ? "Publicada" : "Sin permiso · oculta"}
          </span>
        </div>
      </div>

      {item.width && item.height && Math.max(item.width, item.height) < MIN_GOOD_SIZE && (
        <p className="border-b border-amber-400/20 bg-amber-950/30 px-5 py-3 text-xs text-amber-100">
          Resolución baja ({item.width}×{item.height}). Se ve bien en el marco de portada y en la galería, pero
          para mejor calidad usa la foto original (idealmente de 1600 px o más), no una captura de pantalla.
        </p>
      )}

      <form onSubmit={onSave} className="flex flex-col gap-4 p-5" aria-busy={pending}>
        <div>
          <label htmlFor={`alt-${item.id}`} className="field-label">Descripción (texto alternativo)</label>
          <input id={`alt-${item.id}`} name="alt" defaultValue={item.alt} required minLength={3} maxLength={200} className="field-input" />
        </div>
        <div>
          <label htmlFor={`credit-${item.id}`} className="field-label">Crédito (opcional)</label>
          <input id={`credit-${item.id}`} name="credit" defaultValue={item.credit ?? ""} maxLength={120} placeholder="Foto: @amaru_spgg" className="field-input" />
        </div>
        <div>
          <label htmlFor={`menu-${item.id}`} className="field-label">Foto del platillo</label>
          <select id={`menu-${item.id}`} name="menuItemId" defaultValue={menuItemId ?? ""} className="field-input">
            <option value="">Ninguno</option>
            {menuOptions.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>
        <label className="flex items-start gap-3 text-sm text-cream/80">
          <input type="checkbox" name="cleared" defaultChecked={item.isPermissionCleared} className="mt-1 accent-[var(--gold)]" />
          Tengo permiso del restaurante (o la foto es mía) para publicarla.
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn-gold !px-4 !py-2 text-xs disabled:opacity-60">
            Guardar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => setHeroImageAction(isHero ? null : item.id), isHero ? "Portada quitada" : "Ahora es la portada")}
            className="btn-ghost !px-4 !py-2 text-xs"
          >
            {isHero ? "Quitar portada" : "Usar de portada"}
          </button>
          <span className="ml-auto flex gap-1">
            <button type="button" aria-label="Mover antes" disabled={pending || isFirst} onClick={() => run(() => moveGalleryImageAction(item.id, -1))} className="rounded-full border border-cream/20 px-3 py-1 disabled:opacity-30">←</button>
            <button type="button" aria-label="Mover después" disabled={pending || isLast} onClick={() => run(() => moveGalleryImageAction(item.id, 1))} className="rounded-full border border-cream/20 px-3 py-1 disabled:opacity-30">→</button>
          </span>
        </div>

        <div className="border-t border-cream/10 pt-3 text-xs">
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className="uppercase tracking-[0.2em] text-muted hover:text-red-200">
              Eliminar
            </button>
          ) : (
            <span className="flex flex-wrap items-center gap-3">
              <span className="text-cream/80">Se borra también de Cloudinary. ¿Seguro?</span>
              <button type="button" disabled={pending} onClick={() => run(() => deleteGalleryImageAction(item.id))} className="rounded-full border border-red-400/40 px-3 py-1 uppercase tracking-[0.2em] text-red-200">
                Sí, eliminar
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="uppercase tracking-[0.2em] text-muted">No</button>
            </span>
          )}
        </div>

        {message && (
          <p role={message.kind === "error" ? "alert" : "status"} className={`text-sm ${message.kind === "error" ? "text-red-200" : "text-gold-soft"}`}>
            {message.text}
          </p>
        )}
      </form>
    </li>
  );
}
