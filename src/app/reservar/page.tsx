import type { Metadata } from "next";
import { ReservationForm } from "@/components/reservations/reservation-form";
import { getRestaurantInfo } from "@/lib/data";
import { getBiggestTableSeats, getReservationSettings } from "@/lib/reservations/queries";

export const metadata: Metadata = {
  title: "Reservar",
  description: "Reserva tu mesa en Amaru, San Pedro Garza García.",
};

export default async function ReservePage() {
  const [settings, info, biggestTable] = await Promise.all([getReservationSettings(), getRestaurantInfo(), getBiggestTableSeats()]);
  // Con mesas registradas, el grupo más grande en línea es la mesa más grande.
  const maxPartySize = biggestTable > 0 ? Math.min(settings.maxPartySize, biggestTable) : settings.maxPartySize;
  return (
    <div className="mx-auto max-w-3xl px-6 py-20">
      <p className="eyebrow">Reservaciones</p>
      <h1 className="mt-4 font-display text-5xl md:text-6xl">Reserva tu mesa</h1>
      <p className="mt-4 max-w-xl text-cream/70">
        Elige la fecha y cuántas personas vienen; te mostramos los horarios disponibles.
      </p>
      <div className="mt-12">
        <ReservationForm maxPartySize={maxPartySize} maxDaysAhead={settings.maxDaysAhead} phone={info.phone} />
      </div>
      {info.reservationPolicy && <p className="mt-12 text-sm text-muted">{info.reservationPolicy}</p>}
    </div>
  );
}
