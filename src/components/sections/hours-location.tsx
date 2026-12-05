import type { Day, Info } from "@/lib/data";
import { dayName, formatTime, weekOrder } from "@/lib/hours";

export function HoursLocation({ info, hours }: { info: Info; hours: Day[] }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-16 px-6 py-24 md:grid-cols-2">
      <div id="horarios" className="scroll-mt-24">
        <p className="eyebrow">Horarios</p>
        <h2 className="mt-4 font-display text-4xl">Te esperamos</h2>
        <dl className="mt-8 divide-y divide-cream/10 border-y border-cream/10">
          {weekOrder(hours).map((d) => (
            <div key={d.dayOfWeek} className="flex justify-between py-3 text-sm">
              <dt className="uppercase tracking-[0.2em] text-cream/80">{dayName(d.dayOfWeek)}</dt>
              <dd className={d.isClosed ? "text-muted" : "text-cream"}>
                {d.isClosed || !d.opensAt || !d.closesAt
                  ? "Cerrado"
                  : `${formatTime(d.opensAt)} – ${formatTime(d.closesAt)}`}
              </dd>
            </div>
          ))}
        </dl>
        {info.reservationPolicy && <p className="mt-6 text-sm text-muted">{info.reservationPolicy}</p>}
      </div>

      <div id="ubicacion" className="scroll-mt-24">
        <p className="eyebrow">Ubicación</p>
        <h2 className="mt-4 font-display text-4xl">Planta alta, San Carlos Valle</h2>
        <address className="mt-8 not-italic leading-relaxed text-cream/80">
          {info.addressLine}
          <br />
          {info.addressDetail}
          <br />
          {info.city} {info.postalCode}
        </address>
        {info.priceRange && <p className="mt-4 text-sm text-muted">Precio promedio: {info.priceRange}</p>}
        <div className="mt-8 flex flex-wrap gap-4">
          {info.mapsUrl && (
            <a href={info.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              Cómo llegar
            </a>
          )}
          <a href={info.reservationUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">
            Reservar en OpenTable
          </a>
        </div>
      </div>
    </section>
  );
}
