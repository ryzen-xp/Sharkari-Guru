import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN;
    if (apiOrigin && new URL(apiOrigin).origin !== apiOrigin) throw new Error("API_ORIGIN must be an origin without a path");
    return apiOrigin ? [{source:"/api/:path*",destination:`${apiOrigin}/api/:path*`}] : [];
  },
};
export default nextConfig;
