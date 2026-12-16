"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteCost } from "./actions";

export function DeleteCostButton({ id, description }: { id: string; description: string }) {
     const [error, setError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     function handleClick() {
          if (!window.confirm(`Hapus biaya "${description}"? Data tetap tersimpan di riwayat audit.`)) return;
          setError(null);
          startTransition(async () => {
               const res = await deleteCost(id);
               if (!res.ok) setError(res.error);
          });
     }

     return (
          <>
               <Button variant="ghost" size="sm" onClick={handleClick} disabled={pending} title={error ?? undefined}>
                    <Trash2 className="h-4 w-4" />
                    Hapus
               </Button>
               {error && <span className="text-xs text-red-600">{error}</span>}
          </>
     );
}