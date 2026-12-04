import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at izabelle.dev/belleias through a rewrite in the portfolio (multi-zones).
  // Keep in sync with lib/base-path.ts.
  basePath: "/belleias",
  async redirects() {
    // The project's own domain has nothing at "/": send it to the app.
    return [{ source: "/", destination: "/belleias", basePath: false, permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
