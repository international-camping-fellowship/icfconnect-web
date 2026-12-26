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
