# Arquitectura — Sitio web Amaru (versión de portafolio)

> Proyecto de estadía. No es el sitio oficial de Amaru.
> Lo marcado como **POR CONFIRMAR** es una suposición o un dato con fuentes que no coinciden.

## 1. Stack

| Capa | Elección | Por qué |
|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | Server Components: el contenido se lee de la BD en el servidor y se sirve como HTML estático cacheado. |
| Estilos | Tailwind CSS 4 | Ya viene con create-next-app; tokens de marca en `globals.css`. |
| Base de datos | PostgreSQL en Neon | Serverless, rama de BD por entorno (dev / preview / prod). |
| ORM | **Drizzle ORM** + drizzle-kit | Esquema en TypeScript, SQL transparente, sin binarios ni motor extra (mejor arranque en frío en Vercel que Prisma), driver HTTP nativo de Neon. |
| Hosting | Vercel | Preview deployment automático por cada Pull Request. |
| Reservas | Enlace a OpenTable | Amaru ya reserva por OpenTable; replicarlo no aporta y duplicaría disponibilidad. |

## 2. Estructura de carpetas

```
amaru-web/
├─ docs/                      # Esta documentación
├─ drizzle/                   # Migraciones SQL generadas (se versionan)
├─ public/                    # Estáticos (fotos SOLO con permiso)
├─ src/
│  ├─ app/                    # Rutas (App Router)
│  │  ├─ layout.tsx           # Fuentes, header, footer, metadata
│  │  ├─ page.tsx             # Inicio: hero, experiencia, insignia, horarios, galería
│  │  └─ menu/page.tsx        # Carta completa
│  ├─ components/
│  │  ├─ site-header.tsx / site-footer.tsx
│  │  └─ sections/            # Una sección de la home por archivo
│  ├─ db/
│  │  ├─ schema.ts            # Tablas (fuente de verdad del modelo)
│  │  ├─ index.ts             # Cliente Neon + Drizzle
│  │  ├─ seed-data.ts         # Contenido real reunido de fuentes públicas
│  │  └─ seed.ts              # Script: npm run db:seed
│  └─ lib/
│     ├─ data.ts              # ÚNICA puerta a los datos ("use cache" + tags)
│     └─ hours.ts             # Formato de horarios
├─ drizzle.config.ts
└─ .env.example
```

Regla: los componentes no importan `@/db`; piden datos a `@/lib/data`. Si no hay `DATABASE_URL`, `data.ts` usa `seed-data.ts`, así el sitio corre sin BD.

## 3. Modelo de datos

```
restaurant_info (1 fila)   nombre, tagline, descripción, dirección, teléfono,
                           maps_url, reservation_url (OpenTable), instagram,
                           price_range, reservation_policy
menu_categories            slug, name, section(food|drinks), sort_order
  └─< menu_items           category_id FK, name, description, price_mxn (nullable),
                           is_signature, is_available, image_url, sort_order
opening_hours              day_of_week 0-6 (único), is_closed, opens_at, closes_at, note
highlights                 title, body, sort_order   ("La experiencia")
gallery_images             src, alt, credit, is_permission_cleared, sort_order
```

Decisiones:
- `price_mxn` en pesos enteros y opcional: no hay menú oficial publicado.
- `closes_at` puede ser menor que `opens_at` (cierre después de medianoche).
- `gallery_images.is_permission_cleared`: el sitio solo muestra fotos con permiso.
- Sin tabla de reservaciones (se usa OpenTable). Posible fase 2: `event_inquiries` para grupos/eventos privados.

## 3.1 Autenticación (fase 1)
- **Better Auth** con adaptador de Drizzle. Tablas `user`, `session`, `account`, `verification` en `src/db/auth-schema.ts` (generado con `npm run auth:generate`; no editar a mano).
- Correo + contraseña (mín. 8). Campo extra `phone`. Plugin `admin` → `user.role` = `user` | `admin`.
- Rutas: `/registro`, `/login`, `/perfil`; API en `/api/auth/*`.
- Protección en dos capas: `src/proxy.ts` redirige rápido si no hay cookie; `requireSession()` / `requireAdmin()` (`src/lib/session.ts`) validan en el servidor. La segunda es la que cuenta.
- El menú de usuario del header se resuelve en el navegador (`useSession`) para que las páginas públicas sigan siendo estáticas.
- Primer admin: registrarse y luego `npm run make-admin -- correo@ejemplo.com`.

## 4. Caché y actualización
Cada función de `lib/data.ts` usa `"use cache"`, `cacheLife("hours")` y un `cacheTag` (`menu`, `hours`, `info`, `highlights`, `gallery`). Las páginas salen estáticas y se refrescan cada hora; en una fase con panel admin se llamaría `revalidateTag("menu")` al guardar.

## 5. Entornos y variables

| Variable | Dónde | Uso |
|---|---|---|
| `DATABASE_URL` | local / Vercel | Conexión *pooled* de Neon (runtime) |
| `DATABASE_URL_UNPOOLED` | local / CI | Conexión directa (migraciones) |
| `NEXT_PUBLIC_SITE_URL` | Vercel | URL canónica |
| `NEXT_PUBLIC_ALLOW_INDEXING` | Vercel | `false` por defecto (portafolio, no indexar) |
| `BETTER_AUTH_SECRET` | local / Vercel | Firma de sesiones (distinto en cada entorno) |
| `BETTER_AUTH_URL` | local / Vercel | URL base del sitio |

Neon: rama `main` → Producción; rama `dev` → local y Previews. La integración Neon ↔ Vercel puede crear una rama de BD por Preview automáticamente.

## 6. Git y GitHub

- **Flujo:** GitHub Flow. `main` siempre desplegable y protegida (solo entra por PR con build verde).
- **Ramas:** `feat/…`, `fix/…`, `chore/…`, `docs/…` (ej. `feat/galeria`, `fix/horario-sabado`).
- **Commits:** Conventional Commits en español: `feat: agrega página de menú`, `fix(db): corrige horario del domingo`, `chore: actualiza dependencias`.
- **PR:** descripción breve + captura; Vercel comenta la URL de Preview.
- **Versiones:** etiquetas `v0.1.0`, `v0.2.0`… al cerrar cada entrega revisada.

## 7. Comandos

```bash
npm run dev          # desarrollo
npm run build        # build de producción
npm run lint && npm run typecheck
npm run db:generate  # genera migración desde schema.ts
npm run db:migrate   # aplica migraciones en Neon
npm run db:seed      # carga el contenido inicial
npm run db:studio    # explorar/editar datos
npm run auth:generate # regenera tablas de auth si cambia src/lib/auth.ts
npm run make-admin -- correo@ejemplo.com
```

## 8. Contenido y derechos
- Logo, fotos y videos de Instagram pertenecen a Amaru. Usar marcadores hasta tener permiso por escrito (o fotos propias).
- No usar datos personales de nadie: solo el teléfono público del negocio.

## 9. Pendientes POR CONFIRMAR
- Horario viernes/sábado: Google dice 5 p.m.; Instagram menciona apertura 1 p.m.
- Descripciones y precios del menú.
- Logotipo en vector y fotografías autorizadas.
- Si el restaurante tiene correo de contacto/eventos.
