import { useRef, useState } from "react";
import { Loader2, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import type { ParsedSheet } from "@/lib/employee-sheet";
import { readEmployeeWorkbook } from "@/lib/employee-sheet.read";
import { syncEmployeeSheet, syncFromOneDrive } from "@/lib/employee-sheet.functions";

/** Upload "HRBP- Emp list.xlsx", check what was found, then update the dashboard. */
export function EmployeeSheetSync() {
  const file = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<(ParsedSheet & { file: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const sync = useServerFn(syncEmployeeSheet);
  const pull = useServerFn(syncFromOneDrive);
  const qc = useQueryClient();
  const auto = useQuery({
    queryKey: ["sheet-sync"],
    queryFn: async () => {
      const { data } = await supabase.from("sheet_sync" as never).select("synced_at,checked_at,message,failed").maybeSingle();
      return data as { synced_at: string | null; checked_at: string | null; message: string | null; failed: boolean } | null;
    },
  });
  const when = (t: string) => new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  const pullNow = async () => {
    setBusy(true); setDone(null);
    try { setDone((await pull()).message); }
    catch (e) { toast.error((e as Error).message, { duration: 10000 }); }
    finally { setBusy(false); qc.invalidateQueries(); }
  };

  const read = async (f: File) => {
    setBusy(true); setDone(null); setParsed(null);
    try {
      setParsed({ ...readEmployeeWorkbook(await f.arrayBuffer()), file: f.name });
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
            The dashboard checks HRBP- Emp list.xlsx in OneDrive every 15 minutes. You can also read it now, or upload a copy. The sheet replaces the columns it has. Potential, succession and career notes are kept.
          </p>
        </div>
        {auto.data?.checked_at && (
          <p className={auto.data.failed ? "text-sm text-destructive" : "text-sm"}>
            Last checked {when(auto.data.checked_at)}{auto.data.synced_at ? `, last updated ${when(auto.data.synced_at)}` : ""}. {auto.data.message}
          </p>
        )}
        <input ref={file} type="file" accept=".xlsx" className="hidden" aria-label="Employee sheet" onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); }} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={pullNow} disabled={busy} variant={parsed ? "outline" : "default"} className="gap-2">
            {busy && !parsed ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Read from OneDrive now
          </Button>
          <Button onClick={() => file.current?.click()} disabled={busy} variant="outline" className="gap-2">
            <Upload className="size-4" /> Upload a copy
          </Button>
        </div>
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
