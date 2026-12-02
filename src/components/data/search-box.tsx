"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export function SearchBox({ placeholder }: { placeholder: string }) {
     const router = useRouter();
     const pathname = usePathname();
     const searchParams = useSearchParams();
     const current = searchParams.get("q") ?? "";
     const [value, setValue] = useState(current);

     // Sinkron saat URL berubah dari luar (tombol Back, dsb.).
     useEffect(() => {
          setValue(current);
     }, [current]);

     // Menunggu pengguna berhenti mengetik sebelum mencari.
     useEffect(() => {
          if (value.trim() === current) return;
          const timer = setTimeout(() => {
               const params = new URLSearchParams(searchParams.toString());
               if (value.trim()) params.set("q", value.trim());
               else params.delete("q");
               params.delete("page");
               const qs = params.toString();
               router.replace(qs ? `${pathname}?${qs}` : pathname);
          }, 350);
          return () => clearTimeout(timer);
     }, [value, current, pathname, router, searchParams]);

     return (
          <div className="relative w-full sm:max-w-xs">
               <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
               <Input
                    type="search"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder={placeholder}
                    className="pl-9"
               />
          </div>
     );
}