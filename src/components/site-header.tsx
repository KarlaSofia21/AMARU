import Link from "next/link";
import { UserMenu } from "@/components/auth/user-menu";

const NAV = [
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/menu", label: "Menú" },
  { href: "/#horarios", label: "Horarios" },
  { href: "/#ubicacion", label: "Ubicación" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-cream/10 bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl 2xl:max-w-7xl items-center justify-between gap-6 px-6 py-4 md:py-5">
        <Link href="/" className="font-sans text-xl tracking-[0.4em] text-gold md:text-2xl" aria-label="Amaru, inicio">
          AMARU
        </Link>
        <nav aria-label="Principal" className="hidden gap-8 md:flex xl:gap-10">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[0.8125rem] uppercase tracking-[0.25em] text-cream/80 transition hover:text-gold"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-6">
          <UserMenu />
          <Link href="/reservar" className="btn-gold !px-5 !py-2.5 !text-[0.8125rem]">
            Reservar
          </Link>
        </div>
      </div>
    </header>
  );
}
