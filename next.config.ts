import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: lets a phone on the home network load the dev server.
  allowedDevOrigins: ["192.168.1.103"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
    ],
  },
};

export default nextConfig;
