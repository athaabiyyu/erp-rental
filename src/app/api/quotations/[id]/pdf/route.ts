import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { buildPdfModel } from "@/lib/pdf-model";
import { readLogoPng, renderPdfBytes } from "@/features/invoices/invoice-pdf";
import { loadQuotationPdfInput } from "@/features/quotations/export-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
     await requireUser();
     const { id } = await params;

     const data = await loadQuotationPdfInput(id);
     if (!data) {
          return NextResponse.json({ error: "Quotation tidak ditemukan." }, { status: 404 });
     }

     try {
          const model = buildPdfModel(data.input, { kind: "QUOTATION", validUntil: data.validUntil });
          const bytes = await renderPdfBytes(model, await readLogoPng());
          return new Response(bytes, {
               headers: {
                    "Content-Type": "application/pdf",
                    "Content-Disposition": `attachment; filename="${data.input.code}.pdf"`,
                    "Cache-Control": "no-store",
               },
          });
     } catch (e) {
          console.error("Export PDF quotation gagal:", e);
          return NextResponse.json({ error: "Gagal membuat file PDF." }, { status: 500 });
     }
}