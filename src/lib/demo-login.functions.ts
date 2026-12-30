import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * TEMPORARY: signs in with an employee ID and nothing else, to show the dashboard before Microsoft sign-in is ready.
 * An employee ID is not a secret, so this is off unless all of these hold:
 *  - it runs on a Vercel preview, never on the live site
 *  - DEMO_LOGIN names the ID, e.g. "F2K0000:name@fieldassist.com" (comma between several)
 *  - today is before ENDS
 * Delete this file when Microsoft sign-in goes in.
 */
const ENDS = "2027-02-01T00:00:00+05:30";

export const demoLogin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ empId: z.string().trim().min(1).max(20) }).parse(d))
  .handler(async ({ data }): Promise<{ token: string } | { refused: string }> => {
    if (process.env.VERCEL_ENV !== "preview") return { refused: "Employee ID sign-in works only on the preview link, not on the live site." };
    if (Date.now() >= Date.parse(ENDS)) return { refused: "Employee ID sign-in has ended. Please use Microsoft sign-in." };
    const allowed = new Map((process.env.DEMO_LOGIN ?? "").split(",").map((x) => x.split(":").map((y) => y.trim())).filter((x) => x.length === 2 && x[0] && x[1]).map(([id, email]) => [id.toUpperCase(), email.toLowerCase()]));
    if (!allowed.size) return { refused: "Employee ID sign-in is not switched on yet. Add DEMO_LOGIN in Vercel, then redeploy." };
    const email = allowed.get(data.empId.toUpperCase());
    if (!email) return { refused: "This employee ID can't sign in to the preview." };
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { refused: "Sign-in is not set up yet. Add SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
    if (error || !link.properties?.hashed_token) {
      console.error("[demo-login]", error?.message ?? "no token returned");
      return { refused: "Sign-in did not go through. Check the Supabase key in Vercel and try again." };
    }
    return { token: link.properties.hashed_token };
  });
