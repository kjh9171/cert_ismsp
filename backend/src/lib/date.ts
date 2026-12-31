/** YYYY-MM-DD 문자열을 UTC Date로 파싱(@db.Date 저장용) */
export function parseDateOnlySafe(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) {
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`유효하지 않은 날짜 형식: ${value}`);
  }
  return d;
}

/** Date | string -> YYYY-MM-DD (UTC 기준) */
export function toDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}
