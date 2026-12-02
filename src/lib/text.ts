/** Form mengirim string kosong; database menyimpan null. */
export function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}
