import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const s = z.string().nullable();
const mail = z.string().email().nullable();
const Person = z.object({
  emp_id: z.string().min(1), name: z.string().min(1), email: mail, job_title: s, level: s, department: z.string().min(1), sub_vertical: s,
  joining_date: z.string().date(), location: s, manager_email: z.string().email(), rollup_manager_email: mail, function_head_email: mail,
  active: z.boolean(), exit_date: z.string().date().nullable(), job_status: s, last_working_day: z.string().date().nullable(), resignation_type: s,
  box_name: s, box_owner_email: mail, box_hrbp_email: mail, hrbp_email: mail, h1_2026_rating: z.number().min(1).max(5).nullable(), is_critical_role: z.boolean(),
});
const Private = z.object({
  emp_id: z.string().min(1), hrbp_rag: z.enum(["green", "amber", "red"]).nullable(), flight_risk: z.enum(["yes", "no"]).nullable(), remarks: s, action_taken: s,
  action_status: s, last_connect: s, nj_rating: z.number().nullable(), leaving_first_thought: s, leaving_trigger: s, leaving_could_have_changed: s,
});
const Login = z.object({ emp_id: z.string().min(1), phone: z.string().regex(/^91[6-9]\d{9}$/) });
// The table does not allow blanks here. The filler is named in unrated_fields, so screens show "–".
const FILLER = { h2_rating: 3, annual_rating: 3, potential_rating: 3, attrition_risk: 0, nine_box_quadrant: "Core Player", rag_status: "green" };
const FILLED = ["h2_rating", "annual_rating", "potential_rating", "attrition_risk"];

/** Makes the database match the employee sheet. The sheet wins for the columns it has; everything else is kept. */
export const syncEmployeeSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ people: z.array(Person).min(1).max(3000), priv: z.array(Private).max(3000), logins: z.array(Login).max(3000) }).parse(d))
  .handler(async ({ data, context }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { supabase: db, userId } = context as unknown as { supabase: any; userId: string };
    const { data: admin } = await db.rpc("has_role", { _user_id: userId, _role: "hrbp_admin" });
    if (!admin) throw new Error("Only an admin can update the employee data.");

    const ready = await db.from("employee_private").select("emp_id").limit(1);
    if (ready.error) throw new Error("The database update hasn't been run yet. Run employee-sheet-database-update.sql first, then try again.");
    const { data: before, error: readError } = await db.from("employees").select("*").limit(5000);
    if (readError) throw new Error(readError.message);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const old = new Map<string, any>((before ?? []).map((e: any) => [e.emp_id, e]));

    const now = new Date().toISOString();
    const rows = data.people.map((p) => {
      const prev = old.get(p.emp_id);
      const next = { ...(prev ?? { ...FILLER, unrated_fields: FILLED }), ...p, sheet_synced_at: now };
      delete next.created_at; delete next.updated_at;
      return next;
    });
    // One statement, so either everyone is updated or nobody is.
    const { error } = await db.from("employees").upsert(rows, { onConflict: "emp_id" });
    if (error) throw new Error(error.message);
    const { error: privError } = await db.from("employee_private").upsert(data.priv.map((p) => ({ ...p, updated_at: now })), { onConflict: "emp_id" });
    if (privError) throw new Error(`Employees were updated, but the confidential notes were not: ${privError.message}`);

    // Move records that still point at a person's previous email.
    const problems: string[] = [];
    const check = (r: { error: { message: string } | null }) => { if (r.error) problems.push(r.error.message); };
    check(await db.from("employee_directory").upsert(data.people.filter((p) => p.email).map((p) => ({ email: p.email, display_name: p.name })), { onConflict: "email" }));
    // Free the numbers of people who left first, in case someone else has one of them now.
    const gone = data.people.filter((p) => !p.active).map((p) => p.emp_id);
    for (let i = 0; i < gone.length; i += 200) check(await db.from("employee_logins").delete().in("emp_id", gone.slice(i, i + 200)));
    let phones = 0;
    if (data.logins.length) {
      const r = await db.from("employee_logins").upsert(data.logins.map((l) => ({ ...l, updated_at: now })), { onConflict: "emp_id" });
      if (r.error) problems.push(`mobile numbers for sign-in were not saved: ${r.error.message}`);
      else phones = data.logins.length;
    }

    const inUse = new Set(data.people.map((p) => p.email));
    const moved = data.people.flatMap((p) => { const was = old.get(p.emp_id)?.email?.toLowerCase(); return was && p.email && was !== p.email && !inUse.has(was) ? [{ was, to: p.email }] : []; });
    for (const { was, to } of moved) {
      check(await db.from("hrbp_actions").update({ manager_email: to }).eq("manager_email", was));
      check(await db.from("open_positions").update({ hiring_manager_email: to }).eq("hiring_manager_email", was));
      check(await db.from("employee_directory").delete().eq("email", was));
    }

    const inserted = data.people.filter((p) => !old.has(p.emp_id)).length;
    const inSheet = new Set(data.people.map((p) => p.emp_id));
    const { data: actor } = await db.rpc("current_user_email");
    check(await db.from("audit_log").insert({ actor_email: String(actor ?? "unknown"), emp_id: "BULK", field: "employee_sheet", old_value: null, new_value: `inserted=${inserted}; updated=${rows.length - inserted}` }));
    return { inserted, phones, updated: rows.length - inserted, notInSheet: [...old.values()].filter((e) => !inSheet.has(e.emp_id)).map((e) => `${e.name} (${e.emp_id})`), problems };
  });
