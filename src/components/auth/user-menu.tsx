"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";

const linkClass = "whitespace-nowrap text-xs uppercase tracking-[0.25em] text-cream/80 transition hover:text-gold";

/** Se resuelve en el navegador para que las páginas públicas sigan siendo estáticas. */
export function UserMenu() {
  const { data, isPending } = useSession();
  if (isPending) return <span className="w-24" aria-hidden />;
  if (!data) {
    return (
      <Link href="/login" className={linkClass}>
        Entrar
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-6">
      {data.user.role === "admin" && (
        <Link href="/admin" className={linkClass}>
          Admin
        </Link>
      )}
      <Link href="/perfil" className={linkClass}>
        Mi perfil
      </Link>
    </div>
  );
}
