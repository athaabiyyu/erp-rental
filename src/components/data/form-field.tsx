import { Label } from "@/components/ui/label";

export function FormField({
     label,
     htmlFor,
     error,
     children,
}: {
     label: string;
     htmlFor: string;
     error?: string;
     children: React.ReactNode;
}) {
     return (
          <div className="space-y-2">
               <Label htmlFor={htmlFor}>{label}</Label>
               {children}
               {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
     );
}