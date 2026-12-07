import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: {
    // Vercel caps request bodies at 4.5 MB; larger files go in as a URL.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default config;
