import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dev only: extra hosts allowed to load the dev server (e.g. your Mac's Wi-Fi IP, to test on a phone).
  // Set LIGHTOUT_DEV_ORIGINS in web/.env.local, comma-separated, so no local address is committed.
  allowedDevOrigins: (process.env.LIGHTOUT_DEV_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  turbopack: {
    root: path.join(__dirname), // this folder; ignore stray lockfiles higher up
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
