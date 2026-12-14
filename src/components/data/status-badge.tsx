import { cn } from "@/lib/utils";
import { VEHICLE_STATUS_LABEL, type VehicleStatusValue } from "@/lib/validations/vehicle";

const base = "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium";

export function StatusBadge({ active }: { active: boolean }) {
     return (
          <span className={cn(base, active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600")}>
               {active ? "Aktif" : "Nonaktif"}
          </span>
     );
}

const vehicleStyles: Record<VehicleStatusValue, string> = {
     TERSEDIA: "bg-emerald-100 text-emerald-700",
     DISEWA: "bg-sky-100 text-sky-700",
     SERVIS: "bg-amber-100 text-amber-700",
     NONAKTIF: "bg-slate-200 text-slate-600",
};

export function VehicleStatusBadge({ status }: { status: VehicleStatusValue }) {
     return <span className={cn(base, vehicleStyles[status])}>{VEHICLE_STATUS_LABEL[status]}</span>;
}

export function AccountTypeBadge({ type }: { type: "KAS" | "BANK" }) {
     return (
          <span className={cn(base, type === "BANK" ? "bg-indigo-100 text-indigo-700" : "bg-orange-100 text-orange-700")}>
               {type === "BANK" ? "Bank" : "Kas"}
          </span>
     );
}