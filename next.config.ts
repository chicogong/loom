import { withBotId } from "botid/next/config";
import type { NextConfig } from "next";

const basePath = process.env.IS_DEMO === "1" ? "/demo" : "";

const nextConfig: NextConfig = {
  ...(basePath
    ? {
        basePath,
        assetPrefix: "/demo-assets",
        redirects: async () => [
          {
            source: "/",
            destination: basePath,
            permanent: false,
            basePath: false,
          },
        ],
      }
    : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  // Browser-automation packages must run as real Node modules, not be bundled.
  serverExternalPackages: [
    "playwright",
    "playwright-core",
    "@sparticuz/chromium",
  ],
  // playwright-core reads browsers.json via fs at runtime; Vercel's file tracer
  // misses it. Include the real file (pnpm's .pnpm path, not the symlink — a
  // symlinked dir glob produces an invalid deployment package).
  outputFileTracingIncludes: {
    "/api/chat": [
      "./node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/browsers.json",
      // @sparticuz/chromium ships the headless Chromium binary as data files
      // under bin/ — the tracer misses them (loaded via fs path, not require).
      "./node_modules/.pnpm/@sparticuz+chromium@148.0.0/node_modules/@sparticuz/chromium/bin/**/*",
    ],
  },
  cacheComponents: true,
  devIndicators: false,
  poweredByHeader: false,
  reactCompiler: true,
  logging: {
    fetches: {
      fullUrl: false,
    },
    incomingRequests: false,
  },
  images: {
    remotePatterns: [
      {
        hostname: "avatar.vercel.sh",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  experimental: {
    prefetchInlining: true,
    cachedNavigations: true,
    appNewScrollHandler: true,
    inlineCss: true,
    turbopackFileSystemCacheForDev: true,
  },
};

export default withBotId(nextConfig);
