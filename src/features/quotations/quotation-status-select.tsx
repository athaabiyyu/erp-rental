"use client";

import { useState, useTransition } from "react";
import { Select } from "@/components/ui/select";
import {
     QUOTATION_STATUSES,
     QUOTATION_STATUS_LABEL,
     type QuotationStatusValue,
} from "@/lib/validations/quotation";
import { changeQuotationStatus } from "./actions";

export function QuotationStatusSelect({ id, status }: { id: string; status: QuotationStatusValue }) {
     const [isPending, startTransition] = useTransition();
     const [error, setError] = useState<string | null>(null);

     return (
          <div>
               <Select
                    aria-label="Ubah status"
                    className="h-8 w-32 py-0 text-xs"
                    value={status}
                    disabled={isPending}
                    onChange={(e) => {
                         const next = e.target.value;
                         setError(null);
                         startTransition(async () => {
                              const result = await changeQuotationStatus(id, next);
                              if (!result.ok) setError(result.error);
                         });
                    }}
               >
                    {QUOTATION_STATUSES.map((s) => (
                         <option key={s} value={s}>
                              {QUOTATION_STATUS_LABEL[s]}
                         </option>
                    ))}
               </Select>
               {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
          </div>
     );
}