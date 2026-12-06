import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/components/auth/profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { MyReservations } from "@/components/reservations/my-reservations";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Mi perfil" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20">
      <p className="eyebrow">Tu cuenta</p>
      <h1 className="mt-4 font-display text-5xl">Mi perfil</h1>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  const { user } = await requireSession("/perfil");
  return (
    <div className="mt-10 grid gap-12 md:grid-cols-[1fr_1fr]">
      <section aria-labelledby="datos">
        <h2 id="datos" className="font-display text-2xl text-gold-soft">Datos personales</h2>
        <p className="mt-2 text-sm text-muted">{user.email}</p>
        <div className="mt-6">
          <ProfileForm name={user.name} phone={user.phone ?? ""} />
        </div>
      </section>
      <aside className="flex flex-col gap-6">
        <section className="rounded-2xl border border-cream/10 p-6">
          <h2 className="font-display text-2xl text-gold-soft">Mis reservaciones</h2>
          <div className="mt-4">
            <MyReservations userId={user.id} />
          </div>
        </section>
        <div><SignOutButton /></div>
      </aside>
    </div>
  );
}
