import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { navItems } from "@/lib/navigation";

export function PagePlaceholder({ href }: { href: string }) {
  const item = navItems.find((entry) => entry.href === href);
  if (!item) return null;

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-muted-foreground">
          <Construction className="h-6 w-6" />
        </span>
        <h2 className="text-lg font-semibold">{item.label}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{item.description}</p>
        <p className="text-sm text-muted-foreground">
          Halaman ini akan dikerjakan di <span className="font-medium text-foreground">Fase {item.phase}</span>.
        </p>
      </CardContent>
    </Card>
  );
}
