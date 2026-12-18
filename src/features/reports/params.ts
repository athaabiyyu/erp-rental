import { isValidDateInput, todayJakartaInput } from "../../lib/date-input";

type ParamValue = string | string[] | undefined;

export type ReportPeriod = { from: string; to: string };
export type ReportPeriodResult = { period: ReportPeriod; error: null } | { period: null; error: string };

function first(value: ParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseReportPeriod(
  params: { from?: ParamValue; to?: ParamValue },
  today = todayJakartaInput(),
): ReportPeriodResult {
  const rawFrom = first(params.from);
  const rawTo = first(params.to);

  if (rawFrom === undefined && rawTo === undefined) {
    return { period: { from: `${today.slice(0, 7)}-01`, to: today }, error: null };
  }
  if (!rawFrom || !rawTo || !isValidDateInput(rawFrom) || !isValidDateInput(rawTo)) {
    return { period: null, error: "Rentang tanggal tidak valid. Isi tanggal awal dan akhir dengan benar." };
  }
  if (rawFrom > rawTo) {
    return { period: null, error: "Tanggal awal tidak boleh setelah tanggal akhir." };
  }

  return { period: { from: rawFrom, to: rawTo }, error: null };
}
