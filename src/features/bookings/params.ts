import type { SearchParams } from "@/lib/pagination";
import { SERVICE_TYPES, type ServiceTypeValue } from "@/lib/validations/booking";

export type BookingListParams = {
     q: string;
     service: ServiceTypeValue | "semua";
     page: number;
};

function first(value: string | string[] | undefined): string | undefined {
     return Array.isArray(value) ? value[0] : value;
}

/** Membaca ?q=&service=&page= dari URL dengan nilai aman. */
export function parseBookingParams(sp: SearchParams): BookingListParams {
     const q = (first(sp.q) ?? "").trim().slice(0, 100);
     const rawService = first(sp.service) ?? "";
     const service = (SERVICE_TYPES as readonly string[]).includes(rawService)
          ? (rawService as ServiceTypeValue)
          : "semua";
     const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);
     return { q, service, page };
}