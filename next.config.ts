import type { NextConfig } from "next";
import { catalogStorageOrigin, publicProductPhotoPath } from "./lib/catalog/images";

const storageOrigin = catalogStorageOrigin(process.env.DATABASE_URL);

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: storageOrigin ? [new URL(`${publicProductPhotoPath}**`, storageOrigin)] : [],
    maximumRedirects: 0,
  },
  turbopack: {
    rules: {
      "supabase-ca.crt": { type: "text" },
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
