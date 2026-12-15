import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Paket PDF dimuat apa adanya oleh Node, tidak dibundel.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Bawa logo ke fungsi serverless export Excel dan PDF di Vercel.
  outputFileTracingIncludes: {
    "/api/invoices/*/excel": ["./public/logo.png"],
    "/api/invoices/*/pdf": ["./public/logo.png"],
    "/api/quotations/*/pdf": ["./public/logo.png"],
  },
};

export default nextConfig;