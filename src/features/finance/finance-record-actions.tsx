"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteExpense, deleteTransfer } from "./actions";

export function DeleteExpenseButton({ id, description }: { id: string; description: string }) {
     const [error, setError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     function handleClick() {
          if (!window.confirm(`Hapus pengeluaran "${description}"? Data tetap tersimpan di riwayat audit.`)) return;
          setError(null);
          startTransition(async () => {
               const result = await deleteExpense(id);
               if (!result.ok) setError(result.error);
          });
     }

     return (
          <>
               <Button variant="ghost" size="sm" onClick={handleClick} disabled={pending} title={error ?? undefined}>
                    <Trash2 className="h-4 w-4" />
                    Hapus
               </Button>
               {error && <span className="text-xs text-destructive">{error}</span>}
          </>
     );
}

export function DeleteTransferButton({ transferId, description }: { transferId: string; description: string }) {
     const [error, setError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     function handleClick() {
          if (!window.confirm(`Hapus transfer "${description}"? Kedua catatan transfer akan dihapus dari saldo.`)) return;
          setError(null);
          startTransition(async () => {
               const result = await deleteTransfer(transferId);
               if (!result.ok) setError(result.error);
          });
     }

     return (
          <>
               <Button variant="ghost" size="sm" onClick={handleClick} disabled={pending} title={error ?? undefined}>
                    <Trash2 className="h-4 w-4" />
                    Hapus
               </Button>
               {error && <span className="text-xs text-destructive">{error}</span>}
          </>
     );
}
