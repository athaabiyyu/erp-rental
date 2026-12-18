"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ReconciliationSourceType } from "@prisma/client";
import { matchReconciliationMovement, unmatchReconciliationMovement } from "./reconciliation-actions";

export function ReconciliationMovementButton({
     reconciliationId,
     sourceType,
     sourceId,
     isMatched,
}: {
     reconciliationId: string;
     sourceType: ReconciliationSourceType;
     sourceId: string;
     isMatched: boolean;
}) {
     const [error, setError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     function handleClick() {
          setError(null);
          startTransition(async () => {
               const result = isMatched
                    ? await unmatchReconciliationMovement({ reconciliationId, sourceType, sourceId })
                    : await matchReconciliationMovement({ reconciliationId, sourceType, sourceId });
               if (!result.ok) setError(result.error);
          });
     }

     return (
          <div className="flex flex-col items-end gap-1">
               <Button
                    variant={isMatched ? "outline" : "default"}
                    size="sm"
                    onClick={handleClick}
                    disabled={pending}
               >
                    {pending ? "Menyimpan..." : isMatched ? "Lepas kecocokan" : "Tandai cocok"}
               </Button>
               {error && <span className="max-w-40 text-right text-xs text-destructive">{error}</span>}
          </div>
     );
}
