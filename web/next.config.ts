import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/base-path";

const nextConfig: NextConfig = {
  // Served at izabelle.dev/belleias through a rewrite in the portfolio (multi-zones).
  basePath: BASE_PATH,
  async redirects() {
    // The project's own domain has nothing at "/": send it to the app.
    return [{ source: "/", destination: BASE_PATH, basePath: false, permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
