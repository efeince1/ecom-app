import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // A <Link> prefetches the shared static shell of its route; URL data (params, searchParams)
  // streams in after the click from behind its Suspense boundary
  partialPrefetching: true,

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