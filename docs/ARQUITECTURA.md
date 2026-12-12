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
| Reservas | Sistema propio (`/reservar`) | Disponibilidad calculada con horarios y capacidad guardados en la BD. |
| Pruebas | Vitest | Pruebas unitarias del motor de disponibilidad (`npm test`). |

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
                           maps_url, instagram,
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
- Reservaciones: ver sección 3.2.

## 3.1 Autenticación (fase 1)
- **Better Auth** con adaptador de Drizzle. Tablas `user`, `session`, `account`, `verification` en `src/db/auth-schema.ts` (generado con `npm run auth:generate`; no editar a mano).
- Correo + contraseña (mín. 8). Campo extra `phone`. Plugin `admin` → `user.role` = `user` | `admin`.
- Rutas: `/registro`, `/login`, `/perfil`; API en `/api/auth/*`.
- Protección en dos capas: `src/proxy.ts` redirige rápido si no hay cookie; `requireSession()` / `requireAdmin()` (`src/lib/session.ts`) validan en el servidor. La segunda es la que cuenta.
- El menú de usuario del header se resuelve en el navegador (`useSession`) para que las páginas públicas sigan siendo estáticas.
- Primer admin: registrarse y luego `npm run make-admin -- correo@ejemplo.com`.

## 3.2 Reservaciones (fase 2)

```
reservation_settings (1 fila)  slot_minutes 30, seating_minutes 120, max_covers 60,
                               max_party_size 10, min_advance_minutes 60, max_days_ahead 60,
                               last_seating_before_close_minutes 90, max_active_per_user 3
reservations                   code (único, p. ej. K7M2QX), user_id FK, date, time, party_size,
                               status (pending|confirmed|completed|cancelled|no_show),
                               occasion, special_request, contact_name, contact_phone
blocked_dates                  date (único), reason
```
Valores de `reservation_settings`: **POR CONFIRMAR** con el restaurante.

- **Motor de disponibilidad** (`src/lib/reservations/availability.ts`): función pura con pruebas. Horarios cada 30 min desde la apertura hasta 90 min antes del cierre (tope 23:30, para que una reservación nunca caiga en el día siguiente). Capacidad = personas en mesas que se traslapan (cada mesa dura 120 min) + el grupo nuevo ≤ `max_covers`.
- **Zona horaria:** todo en hora de Monterrey (`America/Monterrey`), sin importar dónde corra el servidor (Vercel corre en UTC).
- **Crear reservación** (`actions.ts`, Server Action): requiere sesión, valida con Zod, revisa reglas y hace un `INSERT … SELECT … WHERE capacidad` para volver a comprobar el cupo en la misma sentencia. Estado inicial `confirmed`.
- **Cancelar:** solo la persona dueña, solo si está activa y aún no pasa.
- Grupos de más de `max_party_size`: se pide llamar al restaurante.

## 3.3 Imágenes con Cloudinary (fase 3)
- En la BD solo se guarda el `public_id` de Cloudinary: `gallery_images.public_id` (+ ancho/alto), `menu_items.image_public_id` y `restaurant_info.hero_image_id` (portada).
- `CloudImage` (`src/components/media/cloud-image.tsx`) envuelve `CldImage` de **next-cloudinary**: formato y calidad automáticos (`f_auto`, `q_auto`) y tamaños responsivos. Sin foto, muestra el marcador dorado.
- **Subida firmada:** el widget de Cloudinary pide la firma a `POST /api/cloudinary/sign`, que solo responde a administradores y solo firma la carpeta `amaru/`. El secreto nunca llega al navegador.
- `/admin/imagenes`: subir, descripción (alt), crédito, permiso de publicación, usar de portada, asignar a un platillo, ordenar y eliminar (también borra en Cloudinary).
- **Regla de derechos:** toda foto entra oculta (`is_permission_cleared = false`); el sitio solo muestra fotos marcadas con permiso. Quitar el permiso la retira de portada y platillos.
- Después de cada cambio se llama `updateTag("gallery" | "info" | "menu")` para que el sitio público se actualice al momento.

## 3.4 Panel de administración (fase 4)

Todo en `/admin` exige rol `admin` (`requireAdmin()` en las páginas, `getAdminSession()` en cada Server Action).

| Ruta | Qué hace | Archivos |
|---|---|---|
| `/admin` | Resumen del día y accesos | `src/app/admin/page.tsx` |
| `/admin/reservaciones` | Agenda por fecha (`?fecha=YYYY-MM-DD`), próximos 14 días, cambiar estado (confirmar, llegó, no asistió, cancelar) | `reservation-actions.ts`, `reservation-status.tsx` |
| `/admin/menu` | Categorías y platillos: crear, editar, ordenar, borrar; precio vacío = "precio en sitio" | `menu-actions.ts`, `menu-admin.tsx` |
| `/admin/horarios` | Horario semanal, fechas bloqueadas y reglas de reservación | `schedule-actions.ts`, `schedule-admin.tsx` |
| `/admin/mesas` | Mesas por zona: tipo (redonda, cuadrada, rectangular, periquera, booth, barra), sillas, mínimo de personas, activa; distribución sugerida | `table-actions.ts`, `tables-admin.tsx`, `table-icon.tsx`, `src/lib/tables.ts` |
| `/admin/imagenes` | Fotos (fase 3) | `image-actions.ts` |

- Validaciones puras en `src/lib/admin/schemas.ts` (zod), probadas en `src/lib/admin/__tests__/schemas.test.ts`.
- Después de guardar, las acciones llaman `updateTag("menu" | "hours" | "reservation-settings")` y el sitio público se actualiza al momento.
- **Reservas por mesa:** si hay mesas activas, `pickTable()` (en `availability.ts`) asigna la mesa libre más chica con `seats ≥ personas ≥ minSeats` durante `seatingMinutes`; el INSERT vuelve a comprobar en SQL que nadie tenga esa mesa en ese rango. Sin mesas, se usa el cupo general `maxCovers`. En la agenda se puede cambiar la mesa (valida sillas y choques). Migración `0005_mesas`.
- Bloquear una fecha no cancela las reservaciones que ya existían ese día: se revisan en la agenda.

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
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | local / Vercel | Nombre de tu nube (público) |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | local / Vercel | Firmar subidas y borrar (secreto, solo servidor) |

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
npm run lint && npm run typecheck && npm test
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
