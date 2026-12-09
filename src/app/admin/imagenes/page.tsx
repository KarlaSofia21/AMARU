import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GalleryAdminItem } from "@/components/admin/gallery-admin-item";
import { ImageUploader } from "@/components/admin/image-uploader";
import { db } from "@/db";
import * as s from "@/db/schema";
import { CLOUDINARY_FOLDER, isCloudinaryConfigured } from "@/lib/cloudinary";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Imágenes · Administración" };

export default function AdminImagesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Link href="/admin" className="text-xs uppercase tracking-[0.25em] text-muted hover:text-gold">← Panel</Link>
      <h1 className="mt-4 font-display text-5xl">Imágenes</h1>
      <p className="mt-4 max-w-2xl text-sm text-cream/70">
        Las fotos se suben a Cloudinary y entran <strong>ocultas</strong>. Solo aparecen en el sitio cuando marcas que
        tienes permiso para publicarlas. Las fotos de Instagram son del restaurante: pide autorización antes.
      </p>
      <Suspense fallback={<p className="mt-10 text-muted">Cargando…</p>}>
        <AdminImages />
      </Suspense>
    </div>
  );
}

async function AdminImages() {
  await requireAdmin();
  if (!isCloudinaryConfigured()) {
    return (
      <p className="mt-10 rounded-2xl border border-red-400/30 p-6 text-sm text-red-200">
        Falta configurar Cloudinary: agrega NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET
        en tu .env y reinicia el servidor.
      </p>
    );
  }

  const [images, info, menu] = await Promise.all([
    db.select().from(s.galleryImages).orderBy(asc(s.galleryImages.sortOrder), asc(s.galleryImages.id)),
    db.select({ heroImageId: s.restaurantInfo.heroImageId }).from(s.restaurantInfo).limit(1),
    db
      .select({ id: s.menuItems.id, name: s.menuItems.name, category: s.menuCategories.name, imagePublicId: s.menuItems.imagePublicId })
      .from(s.menuItems)
      .innerJoin(s.menuCategories, eq(s.menuItems.categoryId, s.menuCategories.id))
      .orderBy(asc(s.menuCategories.sortOrder), asc(s.menuItems.sortOrder)),
  ]);
  const heroId = info[0]?.heroImageId ?? null;
  const menuOptions = menu.map((m) => ({ id: m.id, label: `${m.category} · ${m.name}` }));

  return (
    <div className="mt-10">
      <ImageUploader
        cloudName={process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!}
        apiKey={process.env.CLOUDINARY_API_KEY!}
        folder={`${CLOUDINARY_FOLDER}/galeria`}
      />
      {images.length === 0 ? (
        <p className="mt-10 text-sm text-muted">Todavía no hay fotos.</p>
      ) : (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {images.map((img, i) => (
            <GalleryAdminItem
              key={img.id}
              item={img}
              isHero={img.publicId === heroId}
              menuItemId={menu.find((m) => m.imagePublicId === img.publicId)?.id ?? null}
              menuOptions={menuOptions}
              isFirst={i === 0}
              isLast={i === images.length - 1}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
