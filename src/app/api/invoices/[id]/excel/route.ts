import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { loadInvoiceSheetInput } from "@/features/invoices/export-data";
import { buildInvoiceWorkbook } from "@/features/invoices/invoice-excel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readLogo(): Promise<Buffer | null> {
     try {
          return await readFile(path.join(process.cwd(), "public", "logo.png"));
     } catch {
          return null;
     }
}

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
          const bytes = await buildInvoiceWorkbook(data.input, await readLogo());
          return new Response(bytes, {
               headers: {
                    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "Content-Disposition": `attachment; filename="${data.input.code}.xlsx"`,
                    "Cache-Control": "no-store",
               },
          });
     } catch (e) {
          console.error("Export Excel invoice gagal:", e);
          return NextResponse.json({ error: "Gagal membuat file Excel." }, { status: 500 });
     }
}