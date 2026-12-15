import { readFile } from "node:fs/promises";
import path from "node:path";
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { PdfModel, PdfRow } from "@/lib/pdf-model";

const COL = { no: "7%", period: "19%", item: "38%", qty: "8%", price: "14%", amount: "14%" };

const s = StyleSheet.create({
     page: { paddingTop: 30, paddingBottom: 30, paddingHorizontal: 36, fontFamily: "Helvetica", fontSize: 9 },
     kop: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
     logo: { width: 110, height: 56, objectFit: "contain", marginRight: 12 },
     kopText: { flex: 1 },
     kopName: { fontFamily: "Helvetica-Bold", fontSize: 11, marginBottom: 2 },
     kopLine: { fontSize: 8 },
     title: { fontFamily: "Courier-Bold", fontSize: 14, marginBottom: 6 },
     metaRow: { flexDirection: "row", justifyContent: "space-between" },
     meta: { fontFamily: "Courier-Bold", fontSize: 9, marginBottom: 3 },
     metaRight: { fontFamily: "Courier-Bold", fontSize: 9, marginBottom: 3, textAlign: "right" },
     table: { marginTop: 10, borderWidth: 0.5 },
     headRow: { flexDirection: "row", backgroundColor: "#D9D9D9", borderBottomWidth: 0.5 },
     body: { minHeight: 240 },
     row: { flexDirection: "row" },
     cell: { paddingVertical: 2, paddingHorizontal: 3, borderRightWidth: 0.5 },
     cellLast: { paddingVertical: 2, paddingHorizontal: 3 },
     headText: { fontFamily: "Courier-Bold", fontSize: 9, textAlign: "center" },
     bottom: { flexDirection: "row", marginTop: 8 },
     noteBox: { flex: 1, paddingRight: 12 },
     noteTitle: { fontFamily: "Helvetica-Bold" },
     summary: { width: "48%" },
     sumRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 1.5 },
     sumText: { fontFamily: "Helvetica-Bold" },
     totalRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 3,
          borderWidth: 0.5,
          paddingVertical: 3,
          paddingHorizontal: 4,
     },
     totalText: { fontFamily: "Helvetica-Bold", fontSize: 13 },
     footer: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
     footTitle: { fontFamily: "Courier-Bold", fontSize: 8, marginBottom: 3 },
     footText: { fontFamily: "Courier", fontSize: 8 },
     signSpace: { height: 36 },
});

type Align = "left" | "center" | "right";

function Cell({
     w,
     align = "left",
     last = false,
     children,
}: {
     w: string;
     align?: Align;
     last?: boolean;
     children: string;
}) {
     return (
          <View style={[last ? s.cellLast : s.cell, { width: w }]}>
               <Text style={{ textAlign: align, fontFamily: "Helvetica-Bold" }}>{children}</Text>
          </View>
     );
}

function BodyRow({ row }: { row: PdfRow }) {
     if (row.kind === "head") {
          return (
               <View style={s.row} wrap={false}>
                    <Cell w={COL.no} align="center">{String(row.no)}</Cell>
                    <Cell w={COL.period}>{row.period}</Cell>
                    <Cell w={COL.item}>{row.service}</Cell>
                    <Cell w={COL.qty}>{""}</Cell>
                    <Cell w={COL.price}>{""}</Cell>
                    <Cell w={COL.amount} last>{""}</Cell>
               </View>
          );
     }
     if (row.kind === "route") {
          return (
               <View style={s.row} wrap={false}>
                    <Cell w={COL.no}>{""}</Cell>
                    <Cell w={COL.period}>{""}</Cell>
                    <Cell w={COL.item}>{row.text}</Cell>
                    <Cell w={COL.qty}>{""}</Cell>
                    <Cell w={COL.price}>{""}</Cell>
                    <Cell w={COL.amount} last>{""}</Cell>
               </View>
          );
     }
     return (
          <View style={s.row} wrap={false}>
               <Cell w={COL.no}>{""}</Cell>
               <Cell w={COL.period}>{""}</Cell>
               <Cell w={COL.item}>{row.description}</Cell>
               <Cell w={COL.qty} align="center">{String(row.qty)}</Cell>
               <Cell w={COL.price} align="right">{row.price}</Cell>
               <Cell w={COL.amount} align="right" last>{row.amount}</Cell>
          </View>
     );
}

export function PdfDocument({ model, logoSrc }: { model: PdfModel; logoSrc: string | null }) {
     const total = model.summary[model.summary.length - 1];
     const others = model.summary.slice(0, -1);

     return (
          <Document title={model.numberLabel} author="ERP Rental">
               <Page size="A4" style={s.page}>
                    <View style={s.kop}>
                         {logoSrc ? <Image src={logoSrc} style={s.logo} /> : null}
                         <View style={s.kopText}>
                              <Text style={s.kopName}>{model.kop.name}</Text>
                              {model.kop.lines.map((line, i) => (
                                   <Text key={i} style={s.kopLine}>
                                        {line}
                                   </Text>
                              ))}
                         </View>
                    </View>

                    <Text style={s.title}>{model.title}</Text>
                    <View style={s.metaRow}>
                         <View>
                              <Text style={s.meta}>{`To    : ${model.to}`}</Text>
                              <Text style={s.meta}>{`Attention : ${model.attention}`}</Text>
                              <Text style={s.meta}>{`Mobile: ${model.mobile}`}</Text>
                         </View>
                         <View>
                              <Text style={s.metaRight}>{model.numberLabel}</Text>
                              <Text style={s.metaRight}>{model.dateLabel}</Text>
                              {model.validUntilLabel ? <Text style={s.metaRight}>{model.validUntilLabel}</Text> : null}
                         </View>
                    </View>

                    <View style={s.table}>
                         <View style={s.headRow}>
                              {(
                                   [
                                        ["NO", COL.no],
                                        ["PERIOD", COL.period],
                                        ["ITEM", COL.item],
                                        ["QTY", COL.qty],
                                        ["PRICE", COL.price],
                                        ["AMOUNT", COL.amount],
                                   ] as const
                              ).map(([label, w], i) => (
                                   <View key={label} style={[i === 5 ? s.cellLast : s.cell, { width: w }]}>
                                        <Text style={s.headText}>{label}</Text>
                                   </View>
                              ))}
                         </View>
                         <View style={s.body}>
                              {model.rows.map((row, i) => (
                                   <BodyRow key={i} row={row} />
                              ))}
                         </View>
                    </View>

                    <View style={s.bottom} wrap={false}>
                         <View style={s.noteBox}>
                              <Text style={s.noteTitle}>Note:</Text>
                              {model.note ? <Text>{model.note}</Text> : null}
                         </View>
                         <View style={s.summary}>
                              {others.map((line) => (
                                   <View key={line.label} style={s.sumRow}>
                                        <Text style={s.sumText}>{line.label}</Text>
                                        <Text style={s.sumText}>{line.value}</Text>
                                   </View>
                              ))}
                              <View style={s.totalRow}>
                                   <Text style={s.sumText}>{total.label}</Text>
                                   <Text style={s.totalText}>{total.value}</Text>
                              </View>
                         </View>
                    </View>

                    <View style={s.footer} wrap={false}>
                         <View>
                              {model.bankLines.length > 0 ? (
                                   <>
                                        <Text style={s.footTitle}>OUR BANK ACCOUNT :</Text>
                                        {model.bankLines.map((line, i) => (
                                             <Text key={i} style={s.footText}>
                                                  {line}
                                             </Text>
                                        ))}
                                   </>
                              ) : null}
                         </View>
                         <View>
                              <Text style={s.footTitle}>Made by:</Text>
                              <View style={s.signSpace} />
                              {model.makerName ? <Text style={s.footText}>{model.makerName}</Text> : null}
                              {model.makerTitle ? <Text style={s.footText}>{model.makerTitle}</Text> : null}
                         </View>
                    </View>
               </Page>
          </Document>
     );
}

/** Baca public/logo.png dari deployment. Null bila tidak ada (PDF tampil tanpa logo). */
export async function readLogoPng(): Promise<Buffer | null> {
     try {
          return await readFile(path.join(process.cwd(), "public", "logo.png"));
     } catch {
          return null;
     }
}

/** Bangun PDF di memori. */
export async function renderPdfBytes(model: PdfModel, logo: Buffer | null) {
     const logoSrc = logo ? `data:image/png;base64,${logo.toString("base64")}` : null;
     const buffer = await renderToBuffer(<PdfDocument model={model} logoSrc={logoSrc} />);
     // Salin ke Uint8Array berbasis ArrayBuffer biasa supaya diterima oleh Response (TypeScript 5.7+).
     const out = new Uint8Array(buffer.byteLength);
     out.set(buffer);
     return out;
}