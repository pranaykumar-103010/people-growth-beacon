import * as XLSX from "xlsx";
import { parseEmployeeSheet, type ParsedSheet } from "./employee-sheet";

/** Reads the workbook file itself, whether it was uploaded or fetched from OneDrive. */
export function readEmployeeWorkbook(bytes: ArrayBuffer): ParsedSheet {
  const wb = XLSX.read(new Uint8Array(bytes), { type: "array" });
  const rows = (name: string) => {
    const n = wb.SheetNames.find((x) => x.trim().toLowerCase() === name);
    return n ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[n], { defval: null }) : [];
  };
  return parseEmployeeSheet(rows("emp list"), rows("box"));
}
