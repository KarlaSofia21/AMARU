import { getRestaurantInfo } from "@/lib/data";

export async function SiteFooter() {
  const info = await getRestaurantInfo();
  return (
    <footer className="border-t border-cream/10 bg-ink-soft">
      <div className="mx-auto grid max-w-6xl 2xl:max-w-7xl gap-8 px-6 py-14 text-[0.9375rem] text-muted md:grid-cols-3">
        <div>
          <p className="font-sans text-lg tracking-[0.4em] text-gold">AMARU</p>
          <p className="mt-2 font-display text-lg italic text-cream/80">{info.tagline}</p>
        </div>
        <address className="not-italic leading-relaxed">
          {info.addressLine}
          <br />
          {info.addressDetail}
          <br />
          {info.city} {info.postalCode}
        </address>
        <div className="flex flex-col gap-2">
          {info.phone && (
            <a href={`tel:${info.phone.replace(/\s/g, "")}`} className="hover:text-gold">
              {info.phone}
            </a>
          )}
          {info.instagramHandle && (
            <a
              href={`https://www.instagram.com/${info.instagramHandle}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold"
            >
              @{info.instagramHandle}
            </a>
          )}
        </div>
      </div>
      <p className="border-t border-cream/5 px-6 py-4 text-center text-xs text-muted/70">
        Proyecto de portafolio con fines académicos. No es el sitio oficial de Amaru.
      </p>
    </footer>
  );
}
