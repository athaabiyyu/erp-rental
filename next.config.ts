import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Bawa logo ke fungsi serverless export Excel di Vercel.
  outputFileTracingIncludes: {
    "/api/invoices/*/excel": ["./public/logo.png"],
  },
};

export default nextConfig;