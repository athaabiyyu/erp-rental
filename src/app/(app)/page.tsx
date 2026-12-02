import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { navItems } from "@/lib/navigation";
import { requireUser } from "@/lib/session";

const tiles = [
  { href: "/bookings", className: "bg-blue-500" },
  { href: "/invoices", className: "bg-orange-500" },
  { href: "/fleet", className: "bg-teal-500" },
  { href: "/finance", className: "bg-emerald-500" },
];

// Angka diisi di Fase 7 setelah semua modul sumber data selesai.
const summary = [
  { label: "Omzet bulan ini", phase: 7 },
  { label: "Pengeluaran bulan ini", phase: 7 },
  { label: "Laba bersih", phase: 7 },
  { label: "Piutang pelanggan", phase: 7 },
  { label: "Utang ke vendor", phase: 7 },
  { label: "Saldo kas & bank", phase: 7 },
];

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Halo, {user.name ?? user.username}</h2>
        <p className="text-sm text-muted-foreground">Selamat datang kembali. Pilih modul untuk mulai bekerja.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((tile) => {
          const item = navItems.find((entry) => entry.href === tile.href);
          if (!item) return null;
          const Icon = item.icon;
          return (
            <Link
              key={tile.href}
              href={tile.href}
              className={`flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl text-white shadow-sm transition-transform hover:scale-[1.02] ${tile.className}`}
            >
              <Icon className="h-10 w-10" />
              <span className="text-center text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summary.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-muted-foreground/60">Rp —</p>
              <p className="mt-2 text-xs text-muted-foreground">Aktif di Fase {stat.phase}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Omzet vs Pengeluaran</CardTitle>
            <CardDescription>Grafik per periode akan muncul di Fase 7.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
              Belum ada data
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pengingat jatuh tempo</CardTitle>
            <CardDescription>Pajak, STNK, KIR, dan invoice.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground">
              <CalendarClock className="h-5 w-5" />
              Belum ada pengingat
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
