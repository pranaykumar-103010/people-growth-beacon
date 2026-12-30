import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { applyEmployeeSheet, SheetData } from "./employee-sheet.apply";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = { supabase: any; userId: string };
async function requireAdmin({ supabase: db, userId }: Ctx): Promise<string> {
  const { data: admin } = await db.rpc("has_role", { _user_id: userId, _role: "hrbp_admin" });
  if (!admin) throw new Error("Only an admin can update the employee data.");
  const { data: actor } = await db.rpc("current_user_email");
  return String(actor ?? "unknown");
}

/** An admin uploaded the sheet. */
export const syncEmployeeSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SheetData.parse(d))
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    return applyEmployeeSheet(ctx.supabase, data, await requireAdmin(ctx));
  });

/** An admin asked for the OneDrive sheet to be read now instead of at the next scheduled check. */
export const syncFromOneDrive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const actor = await requireAdmin(context as unknown as Ctx);
    const { runSheetSync } = await import("./sheet-sync.server");
    return runSheetSync({ actor, force: true });
  });
