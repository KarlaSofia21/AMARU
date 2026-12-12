/** Catálogo de tipos de mesa y zonas (textos y valores sugeridos). */
import type { TableShape, TableZone } from "@/db/schema";

export const SHAPES: { value: TableShape; label: string; seats: number; options: number[]; hint: string }[] = [
  { value: "round", label: "Redonda", seats: 4, options: [2, 4, 6, 8, 10], hint: "La más común en salón." },
  { value: "square", label: "Cuadrada", seats: 4, options: [2, 4], hint: "Fácil de juntar con otra." },
  { value: "rectangular", label: "Rectangular", seats: 6, options: [6, 8, 10, 12], hint: "Grupos y eventos." },
  { value: "high_top", label: "Periquera / alta", seats: 4, options: [2, 4], hint: "Bancos altos, cerca de la barra." },
  { value: "booth", label: "Gabinete / booth", seats: 4, options: [4, 6], hint: "Sillón corrido, más privado." },
  { value: "bar", label: "Barra", seats: 2, options: [1, 2, 3, 4], hint: "Lugares en la barra." },
];

export const SHAPE_LABEL = Object.fromEntries(SHAPES.map((x) => [x.value, x.label])) as Record<TableShape, string>;

export const ZONES: { value: TableZone; label: string }[] = [
  { value: "salon", label: "Salón" },
  { value: "terraza", label: "Terraza" },
  { value: "barra", label: "Barra" },
  { value: "privado", label: "Privado" },
];

export const ZONE_LABEL = Object.fromEntries(ZONES.map((z) => [z.value, z.label])) as Record<TableZone, string>;

/** Mínimo sugerido: en mesas grandes no sentar a menos de la mitad. */
export function suggestedMinSeats(seats: number) {
  return seats >= 6 ? Math.ceil(seats / 2) : 1;
}

type Layout = { name: string; shape: TableShape; zone: TableZone; seats: number; minSeats: number };

/** Distribución típica de un speakeasy de ~70 lugares, para empezar y luego ajustar. */
export const SUGGESTED_LAYOUT: Layout[] = [
  ...[1, 2, 3, 4].map((n) => ({ name: `Mesa ${n}`, shape: "round" as const, zone: "salon" as const, seats: 4, minSeats: 2 })),
  ...[5, 6].map((n) => ({ name: `Mesa ${n}`, shape: "square" as const, zone: "salon" as const, seats: 2, minSeats: 1 })),
  ...[7, 8].map((n) => ({ name: `Mesa ${n}`, shape: "round" as const, zone: "salon" as const, seats: 6, minSeats: 3 })),
  { name: "Mesa 9", shape: "rectangular", zone: "salon", seats: 10, minSeats: 6 },
  ...[1, 2, 3].map((n) => ({ name: `Booth ${n}`, shape: "booth" as const, zone: "salon" as const, seats: 4, minSeats: 2 })),
  ...[1, 2, 3, 4].map((n) => ({ name: `Barra ${n}`, shape: "bar" as const, zone: "barra" as const, seats: 2, minSeats: 1 })),
  { name: "Privado", shape: "rectangular", zone: "privado", seats: 12, minSeats: 8 },
];
