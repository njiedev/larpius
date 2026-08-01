import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.4.92"],
  images: {
    remotePatterns: [{ protocol: "http", hostname: "localhost", port: "4000", pathname: "/assets/**" }],
  },
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },
};

export default nextConfig;
