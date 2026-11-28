import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // (keep any other existing options here)

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;