import { MasterDataTabs } from "./tabs";

export default function MasterDataLayout({ children }: { children: React.ReactNode }) {
     return (
          <div className="space-y-6">
               <MasterDataTabs />
               {children}
          </div>
     );
}