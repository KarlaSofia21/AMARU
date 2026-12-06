"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateUser } from "@/lib/auth-client";
import { FormError } from "./auth-card";

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const { error } = await updateUser({
      name: String(form.get("name")).trim(),
      phone: String(form.get("phone")).trim(),
    });
    setPending(false);
    if (error) return setError("No se pudieron guardar los cambios.");
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormError message={error} />
      <div>
        <label htmlFor="name" className="field-label">Nombre</label>
        <input id="name" name="name" defaultValue={name} required maxLength={80} className="field-input" />
      </div>
      <div>
        <label htmlFor="phone" className="field-label">Teléfono</label>
        <input id="phone" name="phone" type="tel" defaultValue={phone} pattern="[0-9+ ()-]{10,20}" className="field-input" />
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn-gold disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        {saved && <span className="text-sm text-gold-soft" role="status">Guardado</span>}
      </div>
    </form>
  );
}
