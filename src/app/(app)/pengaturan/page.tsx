import { Card } from "@/components/ui/card";
import { CompanyForm } from "@/features/company-settings/company-form";
import { getCompanySetting } from "@/features/company-settings/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Pengaturan | ERP Rental, Travel & Tour" };

export default async function SettingsPage() {
     await requireUser();
     const s = await getCompanySetting();

     return (
          <div className="max-w-3xl space-y-4">
               <p className="text-sm text-muted-foreground">
                    Data ini dipakai di kop quotation dan invoice, jadi tidak perlu diketik per dokumen.
               </p>
               <Card className="p-6">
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
               </Card>
          </div>
     );
}