export function AuthCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-6 py-20">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl md:text-5xl">{title}</h1>
      <div className="mt-10">{children}</div>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-red-400/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">
      {message}
    </p>
  );
}
