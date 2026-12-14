"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import { writeAuditLog } from "@/lib/audit";
import type { ActionResult } from "@/lib/action-result";
import { companySchema, type CompanyInput } from "@/lib/validations/company-setting";
import { getCompanySetting } from "./queries";

const PATH = "/pengaturan";

export async function saveCompanySetting(values: CompanyInput): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = companySchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const data = {
          name: v.name,
          address: emptyToNull(v.address),
          phone: emptyToNull(v.phone),
          email: emptyToNull(v.email),
          instagram: emptyToNull(v.instagram),
          website: emptyToNull(v.website),
          invoiceMakerName: emptyToNull(v.invoiceMakerName),
          invoiceMakerTitle: emptyToNull(v.invoiceMakerTitle),
     };

     try {
          const before = await getCompanySetting();
          await db.$transaction(async (tx) => {
               const after = await (tx as unknown as {
                    companySetting: {
                         update: (args: { where: { id: string }; data: typeof data }) => Promise<unknown>;
                    };
               }).companySetting.update({ where: { id: "main" }, data });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "UPDATE",
                    entity: "CompanySetting",
                    entityId: "main",
                    oldValue: before,
                    newValue: after,
               });
          });
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}