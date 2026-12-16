import type { NextConfig } from "next";
import { catalogStorageOrigin, publicStoragePath } from "./lib/catalog/images";

const storageOrigin = catalogStorageOrigin(process.env.DATABASE_URL);

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/*": ["./prisma/supabase-ca.crt"],
  },
  images: {
    remotePatterns: storageOrigin ? [new URL(`${publicStoragePath}**`, storageOrigin)] : [],
    maximumRedirects: 0,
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
