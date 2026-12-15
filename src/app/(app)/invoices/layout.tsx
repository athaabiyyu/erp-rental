import { InvoicesTabs } from "./tabs";

export default function InvoicesLayout({ children }: { children: React.ReactNode }) {
     return (
          <div className="space-y-6">
               <InvoicesTabs />
               {children}
          </div>
     );
}