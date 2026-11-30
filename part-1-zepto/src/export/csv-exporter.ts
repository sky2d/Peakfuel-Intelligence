import fs from "node:fs/promises";
import path from "node:path";
import { ZEPTO_CSV_HEADERS, type ZeptoCsvRow } from "../validation/zepto-schema";

function escapeCsvField(val: string | number): string {
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeZeptoCsv(rows: ZeptoCsvRow[]): string {
  const headerLine = ZEPTO_CSV_HEADERS.join(",");
  const dataLines = rows.map((row) =>
    ZEPTO_CSV_HEADERS.map((h) => escapeCsvField(row[h])).join(","),
  );
  return [headerLine, ...dataLines].join("\n") + "\n";
}

export async function writeZeptoCsv(rows: ZeptoCsvRow[], outPath: string): Promise<void> {
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, serializeZeptoCsv(rows), "utf8");
}
