import { CompanyForm } from "@/features/company-settings/company-form";
import { getCompanySetting } from "@/features/company-settings/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Pengaturan | ERP Rental, Travel & Tour" };

export default async function SettingsPage() {
     await requireUser();
     const s = await getCompanySetting();

     return (
          <div className="space-y-5">
               <div>
                    <h1 className="font-display text-2xl font-semibold">Pengaturan Perusahaan &amp; Kop Dokumen</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                         Data ini dipakai di kop quotation dan invoice, jadi tidak perlu diketik ulang per dokumen.
                    </p>
               </div>
               <CompanyForm
                    initial={{
                         name: s.name,
                         address: s.address ?? "",
                         phone: s.phone ?? "",
                         email: s.email ?? "",
                         instagram: s.instagram ?? "",
                         website: s.website ?? "",
                         invoiceMakerName: s.invoiceMakerName ?? "",
                         invoiceMakerTitle: s.invoiceMakerTitle ?? "",
                    }}
               />
          </div>
     );
}