import type { Response } from "express";

export interface CsvColumn<T> {
  key: keyof T & string;
  header: string;
  /** 값 가공(날짜 포맷 등) */
  format?: (row: T) => string | number | null | undefined;
}

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** UTF-8 BOM이 포함된 CSV 문자열 생성(Excel 한글 깨짐 방지) */
export function toCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<CsvColumn<T>>,
): string {
  const header = columns.map((c) => escapeCell(c.header)).join(",");
  const body = rows.map((row) =>
    columns
      .map((c) => {
        const v = c.format ? c.format(row) : row[c.key];
        return escapeCell(v);
      })
      .join(","),
  );
  const BOM = "﻿";
  return BOM + [header, ...body].join("\r\n");
}

export function sendCsv(res: Response, fileName: string, csv: string): void {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  );
  res.setHeader("Cache-Control", "no-store");
  res.send(csv);
}

/** Date | string -> YYYY-MM-DD (UTC 기준, @db.Date는 UTC 자정으로 조회됨) */
export function toDateOnly(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}
