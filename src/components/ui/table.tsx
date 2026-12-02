import * as React from "react";
import { cn } from "@/lib/utils";

export function Table({ className, ...props }: React.ComponentProps<"table">) {
     return (
          <div className="w-full overflow-x-auto">
               <table className={cn("w-full text-sm", className)} {...props} />
          </div>
     );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
     return <thead className={cn("border-b bg-muted/50 text-left text-muted-foreground", className)} {...props} />;
}

export function TableBody(props: React.ComponentProps<"tbody">) {
     return <tbody {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
     return <tr className={cn("border-b last:border-0", className)} {...props} />;
}

export function TableHead({ className, ...props }: React.ComponentProps<"th">) {
     return <th className={cn("whitespace-nowrap px-4 py-3 font-medium", className)} {...props} />;
}

export function TableCell({ className, ...props }: React.ComponentProps<"td">) {
     return <td className={cn("px-4 py-3 align-top", className)} {...props} />;
}