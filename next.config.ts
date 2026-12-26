import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/api/chibi": ["./src/assets/**/*"],
  },
};

export default nextConfig;
