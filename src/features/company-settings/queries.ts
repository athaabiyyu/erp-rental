import { db } from "@/lib/db";

/** Satu baris saja (id "main"). Dibuat otomatis kalau belum ada. */
export async function getCompanySetting() {
     return (db as any).companySetting.upsert({
          where: { id: "main" },
          update: {},
          create: { id: "main", name: "Raincar Nation Indonesia" },
     });
}