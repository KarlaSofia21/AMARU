import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // En Windows, la caché en disco de Turbopack a veces conservaba un CSS de
    // Tailwind viejo (clases nuevas sin estilos). Arranca un poco más lento,
    // pero siempre genera el CSS actual.
    turbopackFileSystemCacheForDev: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
