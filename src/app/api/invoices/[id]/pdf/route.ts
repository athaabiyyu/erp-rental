import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { buildPdfModel } from "@/lib/pdf-model";
import { loadInvoiceSheetInput } from "@/features/invoices/export-data";
import { readLogoPng, renderPdfBytes } from "@/features/invoices/invoice-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
     await requireUser();
     const { id } = await params;

     const data = await loadInvoiceSheetInput(id);
     if (!data) {
          return NextResponse.json({ error: "Invoice tidak ditemukan." }, { status: 404 });
     }
     if (data.status === "VOID") {
          return NextResponse.json({ error: "Invoice yang sudah di-void tidak bisa diunduh." }, { status: 400 });
     }

     try {
          const model = buildPdfModel(data.input, { kind: "INVOICE" });
          const bytes = await renderPdfBytes(model, await readLogoPng());
          return new Response(bytes, {
               headers: {
                    "Content-Type": "application/pdf",
                    "Content-Disposition": `attachment; filename="${data.input.code}.pdf"`,
                    "Cache-Control": "no-store",
               },
          });
     } catch (e) {
          console.error("Export PDF invoice gagal:", e);
          return NextResponse.json({ error: "Gagal membuat file PDF." }, { status: 500 });
     }
}