import type { TableShape } from "@/db/schema";

/**
 * Dibujo simple de la mesa vista desde arriba, con sus sillas alrededor.
 * Solo decorativo (aria-hidden): el texto de al lado dice forma y sillas.
 */
export function TableIcon({ shape, seats, className = "" }: { shape: TableShape; seats: number; className?: string }) {
  const n = Math.min(seats, 12);
  const chairs: { x: number; y: number }[] = [];

  if (shape === "round") {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      chairs.push({ x: 50 + Math.cos(a) * 38, y: 50 + Math.sin(a) * 38 });
    }
  } else if (shape === "bar") {
    for (let i = 0; i < n; i++) chairs.push({ x: 50 + (i - (n - 1) / 2) * 16, y: 70 });
  } else if (shape === "booth") {
    // Sillón en U: sillas a los lados
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? 20 : 80;
      const row = Math.floor(i / 2);
      const rows = Math.ceil(n / 2);
      chairs.push({ x: side, y: 50 + (row - (rows - 1) / 2) * 18 });
    }
  } else {
    // Cuadrada / rectangular / periquera: sillas arriba y abajo
    const top = Math.ceil(n / 2);
    const bottom = n - top;
    for (let i = 0; i < top; i++) chairs.push({ x: 50 + (i - (top - 1) / 2) * 16, y: 18 });
    for (let i = 0; i < bottom; i++) chairs.push({ x: 50 + (i - (bottom - 1) / 2) * 16, y: 82 });
  }

  const wide = Math.max(28, Math.ceil(n / 2) * 16);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {shape === "round" && <circle cx="50" cy="50" r="24" className="fill-gold/15 stroke-gold" strokeWidth="1.5" />}
      {shape === "bar" && <rect x="8" y="34" width="84" height="18" rx="4" className="fill-gold/15 stroke-gold" strokeWidth="1.5" />}
      {shape === "booth" && (
        <>
          <path d="M10 20 V80 H90 V20" className="fill-none stroke-cream/30" strokeWidth="6" />
          <rect x="32" y="30" width="36" height="40" rx="4" className="fill-gold/15 stroke-gold" strokeWidth="1.5" />
        </>
      )}
      {(shape === "square" || shape === "rectangular" || shape === "high_top") && (
        <rect
          x={50 - (shape === "square" ? 18 : wide / 2)}
          y="30"
          width={shape === "square" ? 36 : wide}
          height="40"
          rx={shape === "high_top" ? 20 : 4}
          className="fill-gold/15 stroke-gold"
          strokeWidth="1.5"
        />
      )}
      {chairs.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r="6" className="fill-cream/70" />
      ))}
    </svg>
  );
}
