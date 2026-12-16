
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Existing Next.js configuration
  cacheComponents: true,
  partialPrefetching: true,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // Proxy requests through Vercel
  async rewrites() {
    return [
      {
        source: "/backend-api/:path*",
        destination:
          "https://varu-shreya-api.onrender.com/:path*",
      },
    ];
  },
};

export default nextConfig;
