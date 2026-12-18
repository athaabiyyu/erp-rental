import { QUOTATION_STATUSES, type QuotationStatusValue } from "@/lib/validations/quotation";
import {
     SERVICE_TYPES,
     SERVICE_TYPE_LABEL,
     type ServiceTypeValue,
} from "@/lib/validations/booking";

export const SERVICE_VALUES = SERVICE_TYPES;
export type ServiceValue = ServiceTypeValue;

export const SERVICE_FILTER_LABEL: Record<ServiceValue | "semua", string> = {
     semua: "Semua",
     ...SERVICE_TYPE_LABEL,
};

export type QuotationListParams = {
     q: string;
     status: QuotationStatusValue | "semua";
     service: ServiceValue | "semua";
     page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
     return Array.isArray(value) ? value[0] : value;
}

export function parseQuotationParams(raw: RawParams): QuotationListParams {
     const q = (first(raw.q) ?? "").trim().slice(0, 100);
     const statusRaw = first(raw.status);
     const serviceRaw = first(raw.service);
     const pageNumber = Number(first(raw.page));

     return {
          q,
          status: QUOTATION_STATUSES.find((s) => s === statusRaw) ?? "semua",
          service: SERVICE_VALUES.find((s) => s === serviceRaw) ?? "semua",
          page: Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1,
     };
}

export function buildQuotationHref(params: QuotationListParams): string {
     const sp = new URLSearchParams();
     if (params.q) sp.set("q", params.q);
     if (params.status !== "semua") sp.set("status", params.status);
     if (params.service !== "semua") sp.set("service", params.service);
     if (params.page > 1) sp.set("page", String(params.page));
     const qs = sp.toString();
     return qs ? `/invoices/quotations?${qs}` : "/invoices/quotations";
}