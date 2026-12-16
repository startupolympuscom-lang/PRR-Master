import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // Files read at runtime that the bundler cannot see: client logos and the embedded Postgres engine.
  outputFileTracingIncludes: {
    "/**": ["./public/clients/**/*", "./node_modules/@electric-sql/pglite/dist/**/*"],
  },
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default nextConfig;
