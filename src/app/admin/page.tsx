import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Administración" };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <p className="eyebrow">Panel</p>
      <h1 className="mt-4 font-display text-5xl">Administración</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <AdminContent />
      </Suspense>
    </div>
  );
}

async function AdminContent() {
  const { user } = await requireAdmin();
  return (
    <div className="mt-10">
      <p className="text-cream/80">Hola, {user.name}. Tienes acceso de administrador.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {["Reservaciones", "Menú", "Horarios y días bloqueados", "Galería"].map((item) => (
          <li key={item} className="rounded-2xl border border-cream/10 p-6">
            <p className="font-display text-2xl text-gold-soft">{item}</p>
            <p className="mt-2 text-sm text-muted">Disponible en la fase 4.</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
