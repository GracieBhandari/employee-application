import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hides the small Next.js "N" button shown in development. It sits in the
  // keyboard Tab order, which got in the way of our keyboard tests. Error
  // messages still appear in the browser when something breaks.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
