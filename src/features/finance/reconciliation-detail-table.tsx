import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ReconciliationMovementButton } from "./reconciliation-movements";
import type { ReconciliationMovement } from "./reconciliation-queries";

type MatchRow = ReconciliationMovement & { id: string; isMatched: boolean };

export function ReconciliationDetailTable({
     reconciliationId,
     items,
     matched,
}: {
     reconciliationId: string;
     items: ReconciliationMovement[];
     matched: MatchRow[];
}) {
     return (
          <div className="space-y-5">
               <section className="space-y-2">
                    <div>
                         <h2 className="text-lg font-semibold">Mutasi yang sudah dicocokkan</h2>
                         <p className="text-sm text-muted-foreground">Kecocokan yang dilepas tetap terlihat sebagai riwayat.</p>
                    </div>
                    {matched.length === 0 ? (
                         <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
                              Belum ada mutasi yang dicocokkan.
                         </p>
                    ) : (
                         <Table>
                              <TableHeader>
                                   <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Mutasi</TableHead>
                                        <TableHead>Jenis</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Jumlah</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                   </TableRow>
                              </TableHeader>
                              <TableBody>
                                   {matched.map((row) => (
                                        <TableRow key={row.id}>
                                             <TableCell className="whitespace-nowrap">{formatTanggal(row.date)}</TableCell>
                                             <TableCell>{row.description}</TableCell>
                                             <TableCell>{row.direction === "MASUK" ? "Masuk" : "Keluar"}</TableCell>
                                             <TableCell>{row.isMatched ? "Cocok" : "Dilepas"}</TableCell>
                                             <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(row.amount)}</TableCell>
                                             <TableCell className="text-right">
                                                  {row.isMatched && (
                                                       <ReconciliationMovementButton
                                                            reconciliationId={reconciliationId}
                                                            sourceType={row.sourceType}
                                                            sourceId={row.sourceId}
                                                            isMatched
                                                       />
                                                  )}
                                             </TableCell>
                                        </TableRow>
                                   ))}
                              </TableBody>
                         </Table>
                    )}
               </section>

               <section className="space-y-2">
                    <div>
                         <h2 className="text-lg font-semibold">Mutasi ledger belum dicocokkan</h2>
                         <p className="text-sm text-muted-foreground">Pilih transaksi yang juga terlihat pada rekening koran.</p>
                    </div>
                    {items.length === 0 ? (
                         <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
                              Tidak ada mutasi ledger lain dalam periode ini.
                         </p>
                    ) : (
                         <Table>
                              <TableHeader>
                                   <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Mutasi</TableHead>
                                        <TableHead>Jenis</TableHead>
                                        <TableHead className="text-right">Jumlah</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                   </TableRow>
                              </TableHeader>
                              <TableBody>
                                   {items.map((row) => (
                                        <TableRow key={`${row.sourceType}:${row.sourceId}`}>
                                             <TableCell className="whitespace-nowrap">{formatTanggal(row.date)}</TableCell>
                                             <TableCell>{row.description}</TableCell>
                                             <TableCell>{row.direction === "MASUK" ? "Masuk" : "Keluar"}</TableCell>
                                             <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(row.amount)}</TableCell>
                                             <TableCell className="text-right">
                                                  <ReconciliationMovementButton
                                                       reconciliationId={reconciliationId}
                                                       sourceType={row.sourceType}
                                                       sourceId={row.sourceId}
                                                       isMatched={false}
                                                  />
                                             </TableCell>
                                        </TableRow>
                                   ))}
                              </TableBody>
                         </Table>
                    )}
               </section>
          </div>
     );
}
