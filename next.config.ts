import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === "true" });

const nextConfig: NextConfig = {
  // Caching uses route `revalidate`, unstable_cache tags and revalidateTag (the "previous model"),
  // which maps one-to-one onto the SSG/ISR/SSR/CSR matrix in the brief. Cache Components is off on purpose.
  cacheComponents: false,
  poweredByHeader: false,
  // Product photos arrive in the Server Action body (default limit 1 MB); validation caps them at 4 MB in total.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: {
    // Vendor uploads are served from Postgres by our own route handler; add remotePatterns here when moving to S3/R2.
    localPatterns: [{ pathname: "/api/uploads/**", search: "" }, { pathname: "/catalog/**", search: "" }],
    remotePatterns: process.env.UPLOAD_CDN_HOST ? [{ protocol: "https", hostname: process.env.UPLOAD_CDN_HOST }] : [],
  },
  async redirects() {
    return [
      // Old links should update in browsers and search engines: permanent (308).
      { source: "/shop/:id", destination: "/products/:id", permanent: true },
      // Help moved for good; :path* keeps the article path.
      { source: "/old-help/:path*", destination: "/help/:path*", permanent: true },
    ];
  },
  async rewrites() {
    // Short URL: /s/robotics-club serves /vendors/robotics-club but the address bar keeps the short link.
    return [{ source: "/s/:slug", destination: "/vendors/:slug" }];
  },
};

export default withBundleAnalyzer(nextConfig);
