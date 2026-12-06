import type { ReservationOccasion, ReservationStatus } from "@/db/schema";

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No asistió",
};

export const OCCASION_LABEL: Record<ReservationOccasion, string> = {
  birthday: "Cumpleaños",
  anniversary: "Aniversario",
  date: "Cita",
  business: "Negocios",
  celebration: "Celebración",
  other: "Otra",
};

export const ACTIVE_STATUSES = ["pending", "confirmed"] as const satisfies ReservationStatus[];
