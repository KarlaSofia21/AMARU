import Link from "next/link";
import { UserMenu } from "@/components/auth/user-menu";
import { getRestaurantInfo } from "@/lib/data";

const NAV = [
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/menu", label: "Menú" },
  { href: "/#horarios", label: "Horarios" },
  { href: "/#ubicacion", label: "Ubicación" },
];

export async function SiteHeader() {
  const info = await getRestaurantInfo();
  return (
    <header className="sticky top-0 z-50 border-b border-cream/10 bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
        <Link href="/" className="font-sans text-xl tracking-[0.4em] text-gold" aria-label="Amaru, inicio">
          AMARU
        </Link>
        <nav aria-label="Principal" className="hidden gap-8 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-xs uppercase tracking-[0.25em] text-cream/80 transition hover:text-gold"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-6">
          <UserMenu />
          <a href={info.reservationUrl} target="_blank" rel="noopener noreferrer" className="btn-gold !px-5 !py-2 text-xs">
            Reservar
          </a>
        </div>
      </div>
    </header>
  );
}
