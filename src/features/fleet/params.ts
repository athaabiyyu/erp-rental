import { todayJakartaInput } from "@/lib/date-input";
import { isValidMonth } from "@/lib/schedule-calc";

export const FLEET_VIEWS = ["kendaraan", "driver", "daftar"] as const;
export type FleetView = (typeof FLEET_VIEWS)[number];

export type FleetParams = { view: FleetView; month: string; page: number };

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
     return typeof v === "string" ? v : "";
}

export function parseFleetParams(sp: RawParams): FleetParams {
     const rawView = first(sp.view);
     const view = FLEET_VIEWS.find((v) => v === rawView) ?? "kendaraan";
     const rawMonth = first(sp.bulan);
     const month = isValidMonth(rawMonth) ? rawMonth : todayJakartaInput().slice(0, 7);
     const page = Math.max(1, Number.parseInt(first(sp.page) || "1", 10) || 1);
     return { view, month, page };
}

export function buildFleetHref(p: FleetParams): string {
     const q = new URLSearchParams();
     if (p.view !== "kendaraan") q.set("view", p.view);
     if (p.view === "daftar") {
          if (p.page > 1) q.set("page", String(p.page));
     } else {
          q.set("bulan", p.month);
     }
     const s = q.toString();
     return s ? `/fleet?${s}` : "/fleet";
}