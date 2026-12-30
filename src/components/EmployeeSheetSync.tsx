import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { parseEmployeeSheet, type ParsedSheet } from "@/lib/employee-sheet";
import { syncEmployeeSheet } from "@/lib/employee-sheet.functions";

/** Upload "HRBP- Emp list.xlsx", check what was found, then update the dashboard. */
export function EmployeeSheetSync() {
  const file = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<(ParsedSheet & { file: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const sync = useServerFn(syncEmployeeSheet);
  const qc = useQueryClient();

  const read = async (f: File) => {
    setBusy(true); setDone(null); setParsed(null);
    try {
      const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: "array" });
      const rows = (name: string) => {
        const n = wb.SheetNames.find((x) => x.trim().toLowerCase() === name);
        return n ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[n], { defval: null }) : [];
      };
      setParsed({ ...parseEmployeeSheet(rows("emp list"), rows("box")), file: f.name });
    } catch (e) { toast.error((e as Error).message, { duration: 10000 }); }
    finally { setBusy(false); if (file.current) file.current.value = ""; }
  };
  const save = async () => {
    if (!parsed) return;
    setBusy(true);
    try {
      const r = await sync({ data: { people: parsed.people, priv: parsed.priv, logins: parsed.logins } });
      setDone([`Dashboard updated: ${r.inserted} people added, ${r.updated} updated, ${r.phones} mobile numbers saved for sign-in.`,
        r.notInSheet.length ? `Not in the sheet, left as they were: ${r.notInSheet.join(", ")}.` : "",
        r.problems.length ? `Some linked records were not updated: ${r.problems.join("; ")}.` : ""].filter(Boolean).join(" "));
      setParsed(null);
      qc.invalidateQueries();
    } catch (e) { toast.error((e as Error).message, { duration: 10000 }); }
    finally { setBusy(false); }
  };

  const here = parsed?.people.filter((p) => p.active).length ?? 0;
  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div>
          <div className="font-display text-lg">Update from the HRBP employee sheet</div>
          <p className="text-sm text-muted-foreground mt-1">
            Download HRBP- Emp list.xlsx from SharePoint and choose it here. The sheet replaces the columns it has. Potential, succession and career notes are kept.
          </p>
        </div>
        <input ref={file} type="file" accept=".xlsx" className="hidden" aria-label="Employee sheet" onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); }} />
        <Button onClick={() => file.current?.click()} disabled={busy} variant={parsed ? "outline" : "default"} className="gap-2">
          {busy && !parsed ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Choose the sheet
        </Button>
        {parsed && (
          <div className="rounded-lg border p-4 space-y-3 text-sm">
            <p><b>{parsed.file}</b>: {here} current employees and {parsed.people.length - here} who have left. {parsed.logins.length} mobile numbers for sign-in. Nothing is saved yet.</p>
            {parsed.notes.map((n) => (
              <details key={n.title}>
                <summary className="cursor-pointer">{n.title} · {n.items.length}</summary>
                <ul className="mt-1 ml-5 list-disc text-xs text-muted-foreground max-h-48 overflow-y-auto">{n.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </details>
            ))}
            <Button onClick={save} disabled={busy} className="gap-2">{busy && <Loader2 className="size-4 animate-spin" />} Update the dashboard</Button>
          </div>
        )}
        {done && <p className="text-sm" role="status">{done}</p>}
      </CardContent>
    </Card>
  );
}
