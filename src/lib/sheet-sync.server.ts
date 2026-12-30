// Reads the employee sheet straight from OneDrive and updates the dashboard. Server only.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { applyEmployeeSheet, SheetData } from "./employee-sheet.apply";
import { readEmployeeWorkbook } from "./employee-sheet.read";

const SETTINGS = ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "SHEET_DRIVE_ID", "SHEET_ITEM_ID"] as const;

async function graph(url: string, init: RequestInit, what: string): Promise<Response> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  if (res.ok) return res;
  const body = (await res.json().catch(() => null)) as { error?: string | { code?: string } } | null;
  const code = typeof body?.error === "string" ? body.error : body?.error?.code;
  throw new Error(`${what} (Microsoft answered ${res.status}${code ? `, ${code}` : ""}).`);
}

async function openSheet() {
  const missing = SETTINGS.filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`OneDrive is not connected yet. Missing in Vercel: ${missing.join(", ")}.`);
  const env = Object.fromEntries(SETTINGS.map((k) => [k, process.env[k]!.trim()])) as Record<(typeof SETTINGS)[number], string>;
  const token = await graph(`https://login.microsoftonline.com/${encodeURIComponent(env.MS_TENANT_ID)}/oauth2/v2.0/token`, {
    method: "POST",
    body: new URLSearchParams({ client_id: env.MS_CLIENT_ID, client_secret: env.MS_CLIENT_SECRET, scope: "https://graph.microsoft.com/.default", grant_type: "client_credentials" }),
  }, "Could not sign in to Microsoft");
  const headers = { Authorization: `Bearer ${((await token.json()) as { access_token: string }).access_token}` };
  const item = `https://graph.microsoft.com/v1.0/drives/${encodeURIComponent(env.SHEET_DRIVE_ID)}/items/${encodeURIComponent(env.SHEET_ITEM_ID)}`;
  const info = (await (await graph(`${item}?$select=cTag`, { headers }, "Could not find the employee sheet")).json()) as { cTag?: string };
  return { version: info.cTag ?? null, download: async () => (await graph(`${item}/content`, { headers }, "Could not download the employee sheet")).arrayBuffer() };
}

export async function runSheetSync({ actor, force = false }: { actor: string; force?: boolean }): Promise<{ changed: boolean; message: string }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabaseAdmin as any;
  const now = new Date().toISOString();
  const save = async (row: Record<string, unknown>) => {
    const { error } = await db.from("sheet_sync").upsert({ id: true, checked_at: now, ...row }, { onConflict: "id" });
    if (error) throw new Error(`Could not save the update status: ${error.message}`);
  };
  try {
    const { data: last, error } = await db.from("sheet_sync").select("file_version").maybeSingle();
    if (error) throw new Error("The database update for OneDrive hasn't been run yet.");
    const sheet = await openSheet();
    if (!force && sheet.version && sheet.version === last?.file_version) {
      await save({ failed: false });
      return { changed: false, message: "The sheet has not changed." };
    }
    const parsed = readEmployeeWorkbook(await sheet.download());

    // A half-saved or filtered sheet must not empty the dashboard.
    const { count, error: countError } = await db.from("employees").select("emp_id", { count: "exact", head: true }).eq("active", true).not("sheet_synced_at", "is", null);
    if (countError) throw new Error(countError.message);
    const current = parsed.people.filter((p) => p.active).length;
    if (count && current < count * 0.8) throw new Error(`Stopped: the sheet lists ${current} current employees, but the dashboard has ${count}. If that is right, upload the sheet by hand.`);

    const r = await applyEmployeeSheet(db, SheetData.parse({ people: parsed.people, priv: parsed.priv, logins: parsed.logins }), actor);
    const message = [
      `${r.inserted} people added, ${r.updated} updated.`,
      r.notInSheet.length ? `${r.notInSheet.length} people on the dashboard are not in the sheet and were left as they were.` : "",
      r.problems.length ? `Some linked records were not updated: ${r.problems.join("; ")}.` : "",
    ].filter(Boolean).join(" ");
    await save({ failed: false, message, synced_at: now, file_version: sheet.version });
    return { changed: true, message };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await save({ failed: true, message }).catch((x) => console.error("[sheet-sync]", x));
    throw new Error(message);
  }
}
