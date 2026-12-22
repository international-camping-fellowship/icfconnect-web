import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Fotos subidas en Sanity (noticias, galería).
  images: { remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/8z5zhs0u/**" }] },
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
