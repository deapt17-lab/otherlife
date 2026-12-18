import type { NextConfig } from "next";

// PostHog region for the analytics proxy below (US unless the host says EU).
const posthogBase = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "").includes("eu.") ? "eu" : "us";

const nextConfig: NextConfig = {
  // Analytics go through our own domain so ad blockers don't hide a chunk of visitors.
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `https://${posthogBase}-assets.i.posthog.com/static/:path*` },
      { source: "/ingest/array/:path*", destination: `https://${posthogBase}-assets.i.posthog.com/array/:path*` },
      { source: "/ingest/:path*", destination: `https://${posthogBase}.i.posthog.com/:path*` },
    ];
  },
  skipTrailingSlashRedirect: true,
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
};

export default nextConfig;
