import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <AuthCard eyebrow="Bienvenido de vuelta" title="Iniciar sesión">
      <LoginForm />
    </AuthCard>
  );
}
