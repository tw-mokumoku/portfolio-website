import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static browser games in public/<id>/ (synced by scripts/sync-games.mjs), played at /<id>.
  async rewrites() {
    return {
      beforeFiles: ["kageeshi", "bokushu"].map((id) => ({ source: `/${id}`, destination: `/${id}/index.html` })),
    };
  },
};

export default nextConfig;