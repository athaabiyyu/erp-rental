"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { VoidPaymentDialog } from "./void-payment-dialog";
import type { PaymentRow } from "./types";

export function PaymentHistoryDialog({
     code,
     payments,
     children,
}: {
     code: string;
     payments: PaymentRow[];
     children: ReactNode;
}) {
     return (
          <Dialog>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>Riwayat pembayaran {code}</DialogTitle>
                    <DialogDescription>Pembayaran yang dibatalkan tetap tampil tapi tidak dihitung.</DialogDescription>

                    <ul className="mt-4 space-y-3">
                         {payments.map((p) => (
                              <li key={p.id} className="rounded-md border p-3 text-sm">
                                   <div className="flex items-start justify-between gap-3">
                                        <div>
                                             <p className={p.isVoided ? "font-medium line-through text-muted-foreground" : "font-medium"}>
                                                  {p.amountLabel}
                                             </p>
                                             <p className="text-xs text-muted-foreground">
                                                  {p.dateLabel} · {p.typeLabel} · {p.methodLabel} · {p.bankName}
                                             </p>
                                             {p.notes && <p className="mt-1 text-xs">Catatan: {p.notes}</p>}
                                             {p.isVoided && (
                                                  <p className="mt-1 text-xs text-destructive">Dibatalkan. Alasan: {p.voidReason}</p>
                                             )}
                                        </div>
                                        {!p.isVoided && (
                                             <VoidPaymentDialog id={p.id} label={`${p.typeLabel} ${p.amountLabel} tanggal ${p.dateLabel}`}>
                                                  <Button variant="ghost" size="sm" className="text-destructive">
                                                       Batalkan
                                                  </Button>
                                             </VoidPaymentDialog>
                                        )}
                                   </div>
                              </li>
                         ))}
                    </ul>
               </DialogContent>
          </Dialog>
     );
}