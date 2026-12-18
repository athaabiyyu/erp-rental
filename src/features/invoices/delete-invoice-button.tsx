"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteInvoicePermanently } from "./actions";

export function DeleteInvoiceButton({
  id,
  code,
  paymentCount,
}: {
  id: string;
  code: string;
  paymentCount: number;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={isPending}
      title="Hapus invoice dan riwayat pembayarannya secara permanen"
      onClick={() => {
        const paymentText =
          paymentCount > 0
            ? ` ${paymentCount} riwayat pembayaran terkait juga akan dihapus dan tidak lagi dihitung dalam saldo kas.`
            : "";
        if (!window.confirm(`Hapus permanen invoice ${code}?${paymentText} Tindakan ini tidak dapat dibatalkan.`)) {
          return;
        }
        startTransition(async () => {
          const result = await deleteInvoicePermanently(id);
          if (!result.ok) window.alert(result.error);
        });
      }}
    >
      <Trash2 className="h-4 w-4" />
      Hapus permanen
    </Button>
  );
}
