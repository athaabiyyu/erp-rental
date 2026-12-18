import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FinanceReconciliationForm } from "@/features/finance/reconciliation-form";
import { getPaymentBankOptions } from "@/features/payments/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Buat Rekonsiliasi | ERP Rental, Travel & Tour" };

export default async function NewReconciliationPage() {
     await requireUser();
     const accounts = await getPaymentBankOptions();
     return (
          <div className="space-y-4">
               <Link href="/finance/reconciliation" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
                    <ArrowLeft className="h-4 w-4" />Kembali ke Rekonsiliasi
               </Link>
               <div>
                    <h1 className="text-2xl font-semibold">Buat Rekonsiliasi</h1>
                    <p className="text-sm text-muted-foreground">Masukkan periode dan saldo akhir dari rekening koran.</p>
               </div>
               <FinanceReconciliationForm accounts={accounts} />
          </div>
     );
}
