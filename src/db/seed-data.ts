/**
 * Contenido real de Amaru reunido de fuentes públicas (Instagram @amaru_spgg,
 * OpenTable, Google). Lo marcado con "POR CONFIRMAR" es una suposición o hay
 * fuentes que no coinciden: valídalo con el restaurante antes de publicar.
 *
 * Este archivo alimenta dos cosas:
 *  1. `npm run db:seed` para poblar Neon.
 *  2. El sitio cuando no hay DATABASE_URL (modo sin conexión).
 */

export const restaurantSeed = {
  name: "Amaru",
  tagline: "Curated for the discerning.", // bio de Instagram
  description:
    "Restaurante y bar de estilo speakeasy en San Pedro Garza García. Cocina contemporánea e internacional con toques latinos, cortes de carne, mixología de autor y un ambiente íntimo y elegante.",
  addressLine: "Av. José Vasconcelos 616",
  addressDetail: "Planta alta de San Carlos Valle, Valle del Campestre",
  city: "San Pedro Garza García, N.L.",
  postalCode: "66265",
  phone: "+52 81 8378 4792", // teléfono del negocio publicado en Google
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Amaru+Av.+Jos%C3%A9+Vasconcelos+616+San+Pedro+Garza+Garc%C3%ADa",
  instagramHandle: "amaru_spgg",
  priceRange: "$500 MXN o más por persona", // OpenTable; Google indica $400–$1,000
  reservationPolicy:
    "Tolerancia de 10 minutos. Si vas a llegar más tarde, llámanos. Valet parking sin costo.",
};

// POR CONFIRMAR con el restaurante: capacidad real del salón y reglas.
export const reservationSettingsSeed = {
  slotMinutes: 30,
  seatingMinutes: 120,
  maxCovers: 60,
  maxPartySize: 10,
  minAdvanceMinutes: 60,
  maxDaysAhead: 60,
  lastSeatingBeforeCloseMinutes: 90,
  maxActivePerUser: 3,
};

type DaySeed = {
  dayOfWeek: number;
  isClosed: boolean;
  opensAt: string | null;
  closesAt: string | null;
  note?: string;
};

export const hoursSeed: DaySeed[] = [
  { dayOfWeek: 0, isClosed: false, opensAt: "13:00", closesAt: "18:00" },
  { dayOfWeek: 1, isClosed: true, opensAt: null, closesAt: null },
  { dayOfWeek: 2, isClosed: false, opensAt: "17:00", closesAt: "00:00" },
  { dayOfWeek: 3, isClosed: false, opensAt: "17:00", closesAt: "00:00" },
  { dayOfWeek: 4, isClosed: false, opensAt: "17:00", closesAt: "00:00" },
  // POR CONFIRMAR: Google dice 5:00 p.m.; Instagram dice que abren desde la 1:00 p.m.
  { dayOfWeek: 5, isClosed: false, opensAt: "17:00", closesAt: "02:00" },
  { dayOfWeek: 6, isClosed: false, opensAt: "17:00", closesAt: "02:00" },
];

type ItemSeed = { name: string; description?: string; isSignature?: boolean };
type CategorySeed = {
  slug: string;
  name: string;
  section: "food" | "drinks";
  description?: string;
  items: ItemSeed[];
};

// Nombres tomados de reels y reseñas. Descripciones y precios: POR CONFIRMAR
// (no hay menú oficial publicado), por eso los precios van vacíos.
export const menuSeed: CategorySeed[] = [
  {
    slug: "entradas",
    name: "Entradas",
    section: "food",
    items: [
      { name: "Tartar de atún", isSignature: true },
      { name: "Aguachile de diezmillo", isSignature: true },
      { name: "Elotitos callejeros" },
      { name: "Ensalada de alcachofa" },
    ],
  },
  {
    slug: "cortes",
    name: "Cortes",
    section: "food",
    description: "Nuestra especialidad.",
    items: [
      { name: "Rib eye a la ceniza", isSignature: true },
      { name: "Rib eye Amaru con chicharrón", isSignature: true },
      { name: "Carrilleras de rib eye" },
    ],
  },
  {
    slug: "fuertes",
    name: "Platos fuertes",
    section: "food",
    items: [{ name: "Cachetada de filete" }, { name: "Salmón" }],
  },
  {
    slug: "postres",
    name: "Postres",
    section: "food",
    items: [{ name: "Pastel de chocolate" }, { name: "Not A Milkshake", isSignature: true }],
  },
  {
    slug: "cocteleria",
    name: "Coctelería de autor",
    section: "drinks",
    items: [{ name: "Mezcalita" }, { name: "Paloma negra", isSignature: true }],
  },
];

// Inspirados en las historias destacadas de Instagram (The Drinks, The Food,
// The Steaks, The Exp.). Redacción propia: ajústala con el restaurante.
export const highlightsSeed = [
  {
    title: "Speakeasy",
    body: "Un espacio íntimo en la planta alta de San Carlos Valle, con luz tenue y ambiente para quedarse.",
  },
  {
    title: "Cortes a la ceniza",
    body: "Rib eye y cortes preparados con técnica de brasa y ceniza, el corazón de la cocina.",
  },
  {
    title: "Mixología de autor",
    body: "Coctelería pensada para acompañar la cocina, de la mezcalita a la paloma negra.",
  },
  {
    title: "Grupos y ocasiones",
    body: "Mesas amplias para celebraciones y cenas especiales. Valet parking sin costo.",
  },
];

// Sin imágenes reales hasta tener permiso por escrito del restaurante.
export const gallerySeed: {
  publicId: string; // public_id de Cloudinary
  alt: string;
  credit?: string;
  isPermissionCleared: boolean;
}[] = [];
