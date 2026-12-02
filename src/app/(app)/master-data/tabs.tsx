"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// `ready: false` = belum dikerjakan; akan diaktifkan di batch berikutnya.
const tabs = [
     { href: "/master-data/customers", label: "Customer", ready: true },
     { href: "/master-data/drivers", label: "Driver", ready: false },
     { href: "/master-data/vendors", label: "Vendor", ready: false },
     { href: "/master-data/vehicles", label: "Kendaraan", ready: false },
     { href: "/master-data/bank-accounts", label: "Rekening", ready: false },
];

export function MasterDataTabs() {
     const pathname = usePathname();

     return (
          <nav className="flex gap-1 overflow-x-auto border-b">
               {tabs.map((tab) =>
                    tab.ready ? (
                         <Link
                              key={tab.href}
                              href={tab.href}
                              className={cn(
                                   "whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                                   pathname.startsWith(tab.href)
                                        ? "border-primary text-foreground"
                                        : "border-transparent text-muted-foreground hover:text-foreground",
                              )}
                         >
                              {tab.label}
                         </Link>
                    ) : (
                         <span
                              key={tab.href}
                              title="Segera hadir"
                              className="cursor-not-allowed whitespace-nowrap border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground/50"
                         >
                              {tab.label}
                         </span>
                    ),
               )}
          </nav>
     );
}