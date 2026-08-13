import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output produces a minimal, self-contained server bundle
  // (node_modules pruned to only what's needed) — much smaller Docker
  // images than copying the full node_modules tree. See Dockerfile.
  output: "standalone",
};

export default nextConfig;
