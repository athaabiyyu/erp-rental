/** Huruf besar dan spasi dirapikan: "  n  1234   ab " -> "N 1234 AB". */
export function normalizePlate(input: string): string {
     return input.trim().toUpperCase().replace(/\s+/g, " ");
}