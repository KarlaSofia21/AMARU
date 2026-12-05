# Amaru — Restaurant & Bar (versión de portafolio)

Sitio web de Amaru, restaurante y bar speakeasy en San Pedro Garza García, N.L. Proyecto de estadía; **no es el sitio oficial**.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Drizzle ORM · PostgreSQL (Neon) · Vercel

## Arranque rápido

```bash
npm install
cp .env.example .env.local   # opcional: sin DATABASE_URL usa datos locales
npm run dev                  # http://localhost:3000
```

## Con base de datos (Neon)

```bash
# 1. Pega tus cadenas de conexión de Neon en .env.local
npm run db:migrate
npm run db:seed
npm run dev
```

Arquitectura, modelo de datos y convenciones de Git: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).
