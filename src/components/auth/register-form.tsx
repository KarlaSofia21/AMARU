"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signUp } from "@/lib/auth-client";
import { FormError } from "./auth-card";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setPending(true);
    const { error } = await signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      phone: String(form.get("phone")).trim() || undefined,
      password,
    });
    setPending(false);
    if (error) {
      setError(
        error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
          ? "Ya existe una cuenta con ese correo."
          : error.code === "PASSWORD_TOO_SHORT"
            ? "La contraseña debe tener al menos 8 caracteres."
            : "No pudimos crear tu cuenta. Intenta de nuevo.",
      );
      return;
    }
    router.replace("/perfil");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormError message={error} />
      <div>
        <label htmlFor="name" className="field-label">Nombre completo</label>
        <input id="name" name="name" autoComplete="name" required maxLength={80} className="field-input" />
      </div>
      <div>
        <label htmlFor="email" className="field-label">Correo</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field-input" />
      </div>
      <div>
        <label htmlFor="phone" className="field-label">Teléfono (para tu reservación)</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" pattern="[0-9+ ()-]{10,20}" className="field-input" />
      </div>
      <div>
        <label htmlFor="password" className="field-label">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="field-input" />
      </div>
      <div>
        <label htmlFor="confirm" className="field-label">Confirmar contraseña</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="field-input" />
      </div>
      <button type="submit" disabled={pending} className="btn-gold disabled:opacity-60">
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </button>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="text-gold hover:underline">Inicia sesión</Link>
      </p>
    </form>
  );
}
