import type { ReactNode } from "react";
import { dmy } from "@/lib/schedule-calc";
import type { ScheduleResource } from "./queries";

export function ScheduleGrid({
     days,
     resources,
     emptyText,
}: {
     days: string[];
     resources: ScheduleResource[];
     emptyText: string;
}) {
     if (resources.length === 0) {
          return <p className="p-10 text-center text-sm text-muted-foreground">{emptyText}</p>;
     }

     const lastDay = days[days.length - 1] ?? "";

     return (
          <div className="overflow-x-auto">
               <table className="w-full border-collapse text-sm">
                    <thead>
                         <tr>
                              <th className="sticky left-0 z-10 min-w-[9rem] border bg-white p-2 text-left font-medium">Nama</th>
                              {days.map((d) => (
                                   <th key={d} className="min-w-[2rem] border bg-slate-50 px-1 py-2 text-center text-xs font-medium">
                                        {Number(d.slice(8))}
                                   </th>
                              ))}
                         </tr>
                    </thead>
                    <tbody>
                         {resources.map((r) => {
                              const cells: ReactNode[] = [];
                              let i = 0;
                              while (i < days.length) {
                                   const day = days[i] ?? "";
                                   const block = r.blocks.find((b) => b.start <= day && day <= b.end);
                                   if (!block) {
                                        cells.push(<td key={day} className="h-9 border" />);
                                        i += 1;
                                        continue;
                                   }
                                   const endDay = block.end < lastDay ? block.end : lastDay;
                                   let span = 1;
                                   while (i + span < days.length && (days[i + span] ?? "") <= endDay) span += 1;
                                   cells.push(
                                        <td key={day} colSpan={span} className="h-9 border p-0.5">
                                             <div
                                                  className="truncate rounded bg-indigo-100 px-1.5 py-1 text-xs font-medium text-indigo-800"
                                                  title={`${block.bookingCode} (${dmy(block.start)} - ${dmy(block.end)})`}
                                             >
                                                  {block.bookingCode}
                                             </div>
                                        </td>,
                                   );
                                   i += span;
                              }

                              return (
                                   <tr key={r.id}>
                                        <td className="sticky left-0 z-10 border bg-white p-2">
                                             <p className="font-medium">{r.label}</p>
                                             {r.sub && <p className="text-xs text-muted-foreground">{r.sub}</p>}
                                        </td>
                                        {cells}
                                   </tr>
                              );
                         })}
                    </tbody>
               </table>
          </div>
     );
}