import type { SearchParams } from "@/lib/pagination";
import {
     BOOKING_STATUSES,
     SERVICE_TYPES,
     type BookingStatusValue,
     type ServiceTypeValue,
} from "@/lib/validations/booking";

export type BookingListParams = {
     q: string;
     status: BookingStatusValue | "semua";
     service: ServiceTypeValue | "semua";
     page: number;
};

function first(value: string | string[] | undefined): string | undefined {
     return Array.isArray(value) ? value[0] : value;
}

/** Membaca ?q=&status=&service=&page= dari URL dengan nilai aman. */
export function parseBookingParams(sp: SearchParams): BookingListParams {
     const q = (first(sp.q) ?? "").trim().slice(0, 100);
     const rawStatus = first(sp.status) ?? "";
     const rawService = first(sp.service) ?? "";
     const status = (BOOKING_STATUSES as readonly string[]).includes(rawStatus)
          ? (rawStatus as BookingStatusValue)
          : "semua";
     const service = (SERVICE_TYPES as readonly string[]).includes(rawService)
          ? (rawService as ServiceTypeValue)
          : "semua";
     const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);
     return { q, status, service, page };
}