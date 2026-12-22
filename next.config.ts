import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.PORTFOLIO_PREVIEW === "1" && { devIndicators: false }),
  // Static browser games in public/<id>/ (synced by scripts/sync-games.mjs), played at /<id>.
  // Films and Shorts are static pages in public/films/<id>/, watched at /films/<id>.
  async rewrites() {
    return {
      beforeFiles: [
        ...["kageeshi", "bokushu"].map((id) => ({ source: `/${id}`, destination: `/${id}/index.html` })),
        { source: "/films/:id", destination: "/films/:id/index.html" },
      ],
    };
  },
};

export default nextConfig;