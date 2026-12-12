import { describe, expect, it } from "vitest";
import { menuItemSchema, openMinutes, settingsSchema, slugify, tableSchema, weekSchema } from "../schemas";

const week = (over: Partial<Record<string, unknown>> = {}) =>
  [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, isClosed: false, opensAt: "17:00", closesAt: "01:00", note: "", ...over }));

describe("slugify", () => {
  it("quita acentos y símbolos", () => {
    expect(slugify("  Coctelería de Autor! ")).toBe("cocteleria-de-autor");
  });
});

describe("menuItemSchema", () => {
  const base = { categoryId: "1", name: "Rib eye", isSignature: false, isAvailable: true };
  it("precio vacío = null (precio en sitio)", () => {
    expect(menuItemSchema.parse({ ...base, priceMxn: "" }).priceMxn).toBeNull();
  });
  it("acepta pesos enteros", () => {
    expect(menuItemSchema.parse({ ...base, priceMxn: "890" }).priceMxn).toBe(890);
  });
  it("rechaza precios negativos o con centavos", () => {
    expect(menuItemSchema.safeParse({ ...base, priceMxn: "-5" }).success).toBe(false);
    expect(menuItemSchema.safeParse({ ...base, priceMxn: "10.5" }).success).toBe(false);
  });
});

describe("weekSchema", () => {
  it("acepta una semana completa", () => {
    expect(weekSchema.safeParse(week()).success).toBe(true);
  });
  it("un día cerrado no guarda horas", () => {
    const days = week();
    days[1] = { ...days[1], isClosed: true };
    expect(weekSchema.parse(days)[1]).toMatchObject({ opensAt: null, closesAt: null });
  });
  it("un día abierto necesita apertura y cierre", () => {
    const days = week();
    days[3] = { ...days[3], closesAt: null as never };
    expect(weekSchema.safeParse(days).success).toBe(false);
  });
  it("rechaza días repetidos", () => {
    const days = week();
    days[6] = { ...days[6], dayOfWeek: 0 };
    expect(weekSchema.safeParse(days).success).toBe(false);
  });
});

describe("openMinutes", () => {
  it("cuenta el cierre después de medianoche", () => {
    expect(openMinutes("17:00", "01:00")).toBe(480);
    expect(openMinutes("13:00", "23:00")).toBe(600);
  });
});

describe("settingsSchema", () => {
  const ok = {
    slotMinutes: "30", seatingMinutes: "120", maxCovers: "60", maxPartySize: "10",
    minAdvanceMinutes: "60", maxDaysAhead: "60", lastSeatingBeforeCloseMinutes: "90", maxActivePerUser: "3",
  };
  it("acepta los valores iniciales", () => {
    expect(settingsSchema.safeParse(ok).success).toBe(true);
  });
  it("no permite más personas por mesa que el cupo", () => {
    expect(settingsSchema.safeParse({ ...ok, maxCovers: "8" }).success).toBe(false);
  });
});

describe("tableSchema", () => {
  const ok = { name: "Mesa 1", shape: "round", zone: "salon", seats: "4", minSeats: "2", isActive: true };
  it("acepta una mesa redonda de 4", () => {
    expect(tableSchema.parse(ok)).toMatchObject({ seats: 4, minSeats: 2 });
  });
  it("el mínimo no puede ser mayor que las sillas", () => {
    expect(tableSchema.safeParse({ ...ok, minSeats: "6" }).success).toBe(false);
  });
  it("rechaza 0 sillas o formas desconocidas", () => {
    expect(tableSchema.safeParse({ ...ok, seats: "0" }).success).toBe(false);
    expect(tableSchema.safeParse({ ...ok, shape: "hexagonal" }).success).toBe(false);
  });
});
