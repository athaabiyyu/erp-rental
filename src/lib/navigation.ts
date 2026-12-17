import {
  BarChart3,
  CalendarCheck,
  Car,
  FileText,
  LayoutDashboard,
  Receipt,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Kelas warna untuk kotak ikon (string utuh agar terbaca Tailwind). */
  iconClass: string;
  /** Fase PRD tempat menu ini diisi. 0 = sudah aktif. */
  phase: number;
};

// Satu pengguna mengakses semua menu, jadi tidak ada filter per role.
export const navItems: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    description: "Ringkasan omzet, biaya, piutang, utang, dan kas.",
    icon: LayoutDashboard,
    iconClass: "bg-blue-500 text-white",
    phase: 0,
  },
  {
    href: "/bookings",
    label: "Booking",
    description: "Pesanan sewa mobil, travel, dan tour.",
    icon: CalendarCheck,
    iconClass: "bg-indigo-500 text-white",
    phase: 3,
  },
  {
    href: "/invoices",
    label: "Quotation & Invoice",
    description: "Penawaran, tagihan, dan pembayaran pelanggan.",
    icon: FileText,
    iconClass: "bg-orange-500 text-white",
    phase: 3,
  },
  {
    href: "/costing",
    label: "Biaya & HPP",
    description: "Biaya aktual per booking, margin, dan utang vendor.",
    icon: Receipt,
    iconClass: "bg-rose-500 text-white",
    phase: 0,
  },
  {
    href: "/fleet",
    label: "Armada",
    description: "Kendaraan, jadwal, servis, pajak, dan dokumen.",
    icon: Car,
    iconClass: "bg-teal-500 text-white",
    phase: 0,
  },
  {
    href: "/finance",
    label: "Keuangan",
    description: "Kas, rekening, transfer, utang-piutang, dan rekonsiliasi.",
    icon: Wallet,
    iconClass: "bg-emerald-500 text-white",
    phase: 0,
  },
  {
    href: "/master-data",
    label: "Master Data",
    description: "Customer, driver, vendor, kendaraan, dan rekening.",
    icon: Users,
    iconClass: "bg-sky-500 text-white",
    phase: 2,
  },
  {
    href: "/reports",
    label: "Laporan",
    description: "Laba rugi, HPP, pendapatan, dan arus kas.",
    icon: BarChart3,
    iconClass: "bg-violet-500 text-white",
    phase: 7,
  },
  {
    href: "/pengaturan",
    label: "Pengaturan",
    description: "Data perusahaan untuk kop quotation dan invoice.",
    icon: Settings,
    iconClass: "bg-slate-500 text-white",
    phase: 0,
  },
];
