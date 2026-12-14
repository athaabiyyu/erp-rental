"use client";

import { useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteBooking } from "./actions";

export function DeleteBookingButton({ id, code }: { id: string; code: string }) {
     const [isPending, startTransition] = useTransition();

     const handleClick = () => {
          if (!window.confirm(`Hapus booking ${code}? Data disembunyikan dari daftar, bukan dihapus permanen.`)) return;
          startTransition(async () => {
               const result = await deleteBooking(id);
               if (!result.ok) window.alert(result.error);
          });
     };

     return (
          <Button variant="ghost" size="sm" onClick={handleClick} disabled={isPending} className="text-destructive">
               {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
               Hapus
          </Button>
     );
}