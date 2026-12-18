"use client";

import { useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deleteBooking } from "./actions";

export function DeleteBookingButton({ id, code, iconOnly = false }: { id: string; code: string; iconOnly?: boolean }) {
     const [isPending, startTransition] = useTransition();

     const handleClick = () => {
          if (!window.confirm(`Hapus booking ${code}? Data disembunyikan dari daftar, bukan dihapus permanen.`)) return;
          startTransition(async () => {
               const result = await deleteBooking(id);
               if (!result.ok) window.alert(result.error);
          });
     };

     return (
          <Button
               variant="ghost"
               size="sm"
               onClick={handleClick}
               disabled={isPending}
               className={cn("text-destructive", iconOnly && "h-8 w-8 px-2")}
               aria-label={`Hapus booking ${code}`}
          >
               {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
               {!iconOnly && "Hapus"}
          </Button>
     );
}