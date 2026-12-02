export const PAGE_SIZE = 20;

export type SearchParams = Record<string, string | string[] | undefined>;
export type StatusFilterValue = "aktif" | "nonaktif" | "semua";
export type ListParams = { q: string; status: StatusFilterValue; page: number };

function first(value: string | string[] | undefined): string | undefined {
     return Array.isArray(value) ? value[0] : value;
}

/** Membaca ?q=...&status=...&page=... dari URL dengan nilai aman. */
export function parseListParams(sp: SearchParams): ListParams {
     const q = (first(sp.q) ?? "").trim().slice(0, 100);
     const rawStatus = first(sp.status);
     const status: StatusFilterValue =
          rawStatus === "nonaktif" || rawStatus === "semua" ? rawStatus : "aktif";
     const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);
     return { q, status, page };
}

export function statusToWhere(status: StatusFilterValue): { isActive?: boolean } {
     if (status === "aktif") return { isActive: true };
     if (status === "nonaktif") return { isActive: false };
     return {};
}

/** Menghitung halaman, skip, dan take. Halaman di luar jangkauan dirapikan. */
export function buildPageMeta(total: number, requestedPage: number) {
     const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
     const page = Math.min(requestedPage, totalPages);
     return { page, totalPages, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE };
}

export function buildHref(
     path: string,
     params: Record<string, string | number | undefined>,
): string {
     const search = new URLSearchParams();
     for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== "") search.set(key, String(value));
     }
     const qs = search.toString();
     return qs ? `${path}?${qs}` : path;
}