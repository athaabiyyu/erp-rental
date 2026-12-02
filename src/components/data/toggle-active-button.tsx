"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

export function ToggleActiveButton({
     id,
     name,
     isActive,
     action,
}: {
     id: string;
     name: string;
     isActive: boolean;
     action: (id: string, isActive: boolean) => Promise<ActionResult>;
}) {
     const [isPending, startTransition] = useTransition();

     const handleClick = () => {
          if (isActive && !window.confirm(`Nonaktifkan "${name}"? Data tidak dihapus dan bisa diaktifkan lagi.`)) {
               return;
          }
          startTransition(async () => {
               const result = await action(id, !isActive);
               if (!result.ok) window.alert(result.error);
          });
     };

     return (
          <Button variant="outline" size="sm" onClick={handleClick} disabled={isPending}>
               {isActive ? "Nonaktifkan" : "Aktifkan"}
          </Button>
     );
}