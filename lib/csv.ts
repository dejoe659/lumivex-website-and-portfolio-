/** RFC 4180 CSV with spreadsheet-formula injection protection (cells starting = + - @ are prefixed). */
export function toCsv(headers: string[], rows: Array<Array<string | number | boolean | Date | null | undefined>>) {
  const esc = (v: unknown) => {
    let s = v instanceof Date ? v.toISOString() : v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
}
