import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // 10 MB of attachments plus the text of the form.
    serverActions: { bodySizeLimit: "11mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" }, // no one can frame our pages
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Request links are secret, so never tell other sites our address.
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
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
