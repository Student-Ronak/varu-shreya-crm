import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,

  async rewrites() {
    return [
      {
        source: "/backend-api/:path*",
        destination: `${process.env.BACKEND_API_URL || "https://skilled-ivory-lapwing-01.hostingersite.com"}/:path*`,
      },
    ];
  },
};

export default nextConfig;