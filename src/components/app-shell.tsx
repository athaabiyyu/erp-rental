"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type AppShellProps = {
  user: { name?: string | null; username: string };
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
};

export function AppShell({ user, logoutAction, children }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const current = navItems.find((item) => isActive(item.href));

  return (
    <div className="min-h-screen">
      {/* Latar gelap saat menu terbuka di HP */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card p-4 transition-transform",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-2 py-2">
          <div>
            <p className="text-2xl font-bold tracking-tight">ERP</p>
            <p className="text-xs text-muted-foreground">Rental · Travel · Tour</p>
          </div>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (window.matchMedia("(max-width: 1023px)").matches) setOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "bg-accent" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", item.iconClass)}>
                  <Icon className="h-4 w-4" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t pt-4">
          <div className="px-2 pb-3">
            <p className="truncate text-sm font-medium">{user.name ?? user.username}</p>
            <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
          </div>
          <form action={logoutAction}>
            <Button type="submit" variant="outline" className="w-full">
              <LogOut className="h-4 w-4" />
              Keluar
            </Button>
          </form>
        </div>
      </aside>

      <div className={cn("transition-[padding] duration-200", open ? "lg:pl-64" : "lg:pl-0")}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setOpen((current) => !current)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">{open ? "Tutup menu" : "Buka menu"}</span>
          </Button>
          <h1 className="text-lg font-semibold">{current?.label ?? "ERP"}</h1>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
