import type { Prisma } from "@prisma/client";

type AuditEntry = {
     actor: { id?: string; name?: string };
     action: string; // mis. "UPDATE", "CREATE", "VOID"
     entity: string; // mis. "CompanySetting", "Invoice"
     entityId: string;
     oldValue?: unknown;
     newValue?: unknown;
};

/** BigInt dan Date diubah ke string supaya aman disimpan sebagai JSON. */
function toJson(value: unknown): Prisma.InputJsonValue | undefined {
     if (value === undefined || value === null) return undefined;
     return JSON.parse(
          JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v)),
     ) as Prisma.InputJsonValue;
}

/** Panggil di dalam db.$transaction (kirim `tx`) agar tercatat bersamaan dengan perubahannya. */
export async function writeAuditLog(tx: Prisma.TransactionClient, entry: AuditEntry) {
     const auditTx = tx as unknown as {
          auditLog: {
               create(args: {
                    data: {
                         userId: string | null;
                         userName: string | null;
                         action: string;
                         entity: string;
                         entityId: string;
                         oldValue: Prisma.InputJsonValue | undefined;
                         newValue: Prisma.InputJsonValue | undefined;
                    };
               }): Promise<unknown>;
          };
     };

     await auditTx.auditLog.create({
          data: {
               userId: entry.actor.id ?? null,
               userName: entry.actor.name ?? null,
               action: entry.action,
               entity: entry.entity,
               entityId: entry.entityId,
               oldValue: toJson(entry.oldValue),
               newValue: toJson(entry.newValue),
          },
     });
}