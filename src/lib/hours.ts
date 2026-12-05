const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export function dayName(day: number) {
  return DAYS[day] ?? "";
}

/** "17:00" -> "5:00 p.m." ; "00:00" -> "12:00 a.m." */
export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "a.m." : "p.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Ordena de martes a lunes, como se lee un horario de restaurante. */
export function weekOrder<T extends { dayOfWeek: number }>(days: T[]) {
  const order = [2, 3, 4, 5, 6, 0, 1];
  return [...days].sort((a, b) => order.indexOf(a.dayOfWeek) - order.indexOf(b.dayOfWeek));
}
