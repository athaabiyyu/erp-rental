import { PrismaClient } from "@prisma/client";

// Satu instance PrismaClient dipakai ulang agar tidak membuka koneksi baru
// setiap hot reload (dev) atau setiap invokasi (serverless). Pooling ditangani
// oleh DATABASE_URL yang mengarah ke host "-pooler" di Neon.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
