import { SERVICE_VALUES, type ServiceValue } from "@/features/quotations/params";
import { INVOICE_STATUSES, type InvoiceStatusValue } from "@/lib/validations/invoice";

export type InvoiceListParams = {
     q: string;
     status: InvoiceStatusValue | "semua";
     service: ServiceValue | "semua";
     page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
     return Array.isArray(value) ? value[0] : value;
}

export function parseInvoiceParams(raw: RawParams): InvoiceListParams {
     const q = (first(raw.q) ?? "").trim().slice(0, 100);
     const statusRaw = first(raw.status);
     const serviceRaw = first(raw.service);
     const pageNumber = Number(first(raw.page));

     return {
          q,
          status: INVOICE_STATUSES.find((s) => s === statusRaw) ?? "semua",
          service: SERVICE_VALUES.find((s) => s === serviceRaw) ?? "semua",
          page: Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1,
     };
}

export function buildInvoiceHref(params: InvoiceListParams): string {
     const sp = new URLSearchParams();
     if (params.q) sp.set("q", params.q);
     if (params.status !== "semua") sp.set("status", params.status);
     if (params.service !== "semua") sp.set("service", params.service);
     if (params.page > 1) sp.set("page", String(params.page));
     const qs = sp.toString();
     return qs ? `/invoices/invoices?${qs}` : "/invoices/invoices";
}