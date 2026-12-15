"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteQuotation } from "./actions";

export function DeleteQuotationButton({ id, code }: { id: string; code: string }) {
     const [isPending, startTransition] = useTransition();

     return (
          <Button
               variant="ghost"
               size="sm"
               className="text-destructive"
               disabled={isPending}
               onClick={() => {
                    if (!window.confirm(`Hapus quotation ${code}? Nomor ini tidak akan dipakai ulang.`)) return;
                    startTransition(async () => {
                         const result = await deleteQuotation(id);
                         if (!result.ok) window.alert(result.error);
                    });
               }}
          >
               <Trash2 className="h-4 w-4" />
               Hapus
          </Button>
     );
}