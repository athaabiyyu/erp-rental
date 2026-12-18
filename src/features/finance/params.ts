import { isValidDateInput } from "../../lib/date-input";
import type { SearchParams } from "../../lib/pagination";

function first(value: string | string[] | undefined): string {
     return (Array.isArray(value) ? value[0] : value) ?? "";
}

export type FinanceLedgerParams = {
     from: string;
     to: string;
     page: number;
     rangeError: string | null;
};

export type FinanceListParams = { q: string; page: number };

export function parseFinanceListParams(searchParams: SearchParams): FinanceListParams {
     const q = first(searchParams.q).trim().slice(0, 100);
     const rawPage = Number.parseInt(first(searchParams.page) || "1", 10);
     return { q, page: Math.max(1, rawPage || 1) };
}

export function parseFinanceLedgerParams(searchParams: SearchParams): FinanceLedgerParams {
     const from = first(searchParams.from);
     const to = first(searchParams.to);
     const rawPage = Number.parseInt(first(searchParams.page) || "1", 10);
     const page = Math.max(1, rawPage || 1);
     let rangeError: string | null = null;

     if ((from && !isValidDateInput(from)) || (to && !isValidDateInput(to))) {
          rangeError = "Rentang tanggal tidak valid.";
     } else if (from && to && from > to) {
          rangeError = "Tanggal awal tidak boleh melewati tanggal akhir.";
     }

     return { from, to, page, rangeError };
}
