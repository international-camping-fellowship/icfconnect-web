import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Fotos subidas en Sanity (noticias, galería).
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/8z5zhs0u/**" },
      // Logos de los Business Affiliates (Supabase, bucket público "logos").
      { protocol: "https", hostname: "nxhlmajlncgdgyppezdr.supabase.co", pathname: "/storage/v1/object/public/logos/**" },
    ],
  },
  // El formulario de alta sube el logo de los Business Affiliates (hasta 2 MB).
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  // Direcciones que cambiaron durante el diseño.
  async redirects() {
    return [
      { source: "/:lang/find-a-camp", destination: "/:lang/member-list", permanent: true },
      { source: "/:lang/member-camps", destination: "/:lang/member-list", permanent: true },
      // La Biblioteca ahora es una sola página con pestañas (31/12/2026).
      { source: "/:lang/library/open", destination: "/:lang/library?who=public", permanent: true },
      { source: "/:lang/library/members", destination: "/:lang/library?who=members", permanent: true },
      { source: "/:lang/library/archive", destination: "/:lang/library", permanent: true },
    ];
  },
  partialPrefetching: true,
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
