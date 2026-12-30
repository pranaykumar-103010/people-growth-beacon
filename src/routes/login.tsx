import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Sparkles, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useServerFn } from "@tanstack/react-start";
import { isAllowedEmail } from "@/lib/types";
import { demoLogin } from "@/lib/demo-login.functions";
import appCss from "../styles.css?url";

type Search = { restricted?: string };

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    restricted: s.restricted ? String(s.restricted) : undefined, // "1" arrives as a number
  }),
  // The app-wide stylesheet stays off the FieldSense page, which brings its own.
  head: () => ({
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" },
    ],
  }),
  component: LoginPage,
});

const RESTRICTED = "Your account is not linked to a current employee record. Contact your HRBP.";

function LoginPage() {
  const { user, email } = useAuth();
  const { restricted } = Route.useSearch();
  const signIn = useServerFn(demoLogin);
  const [blocked, setBlocked] = useState<string | null>(restricted ? RESTRICTED : null);
  const [busy, setBusy] = useState(false);
  const [empId, setEmpId] = useState("");

  // Opens the dashboard once signed in.
  useEffect(() => {
    if (!user) return;
    if (isAllowedEmail(email)) window.location.replace("/");
    else supabase.auth.signOut().then(() => setBlocked(RESTRICTED));
  }, [user, email]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBlocked(null);
    try {
      const r = await signIn({ data: { empId } });
      if ("refused" in r) setBlocked(r.refused);
      else {
        const { error } = await supabase.auth.verifyOtp({ token_hash: r.token, type: "email" });
        if (!error) return; // stay busy: the effect above opens the dashboard
        console.error("[login]", error.message);
        setBlocked("Sign-in did not go through. Please try again.");
      }
    } catch {
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">
      <div className="hidden md:flex bg-sidebar text-sidebar-foreground p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg bg-sidebar-primary grid place-items-center"><Sparkles className="size-5" /></div>
          <div>
            <div className="font-display font-semibold text-lg">Talent IQ</div>
            <div className="text-xs uppercase tracking-widest text-sidebar-foreground/60">Field Assist · Tech HRBP</div>
          </div>
        </div>
        <div>
          <h1 className="font-display text-4xl leading-tight">Talent & Retention Intelligence for managers on the move.</h1>
          <p className="mt-4 text-sidebar-foreground/70 max-w-md">
            Spot attrition risk early. Coach with stay conversations. Turn 1-on-1 notes into real signal.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-sidebar-foreground/70">
          <ShieldCheck className="size-3.5" />
          For current FieldAssist employees only
        </div>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="font-display text-2xl">Sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Enter your employee ID to open the dashboard.
            </p>
          </div>

          {blocked && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 text-rag-red p-3 text-sm">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <span>{blocked}</span>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="emp-id">Employee ID</Label>
              <Input id="emp-id" autoComplete="username" autoCapitalize="characters" autoFocus placeholder="F2K0000" className="h-11"
                value={empId} onChange={(e) => setEmpId(e.target.value)} disabled={busy} />
            </div>
            <Button type="submit" disabled={busy || !empId.trim()} size="lg" className="w-full gap-2">
              {busy && <Loader2 className="size-4 animate-spin" />}
              Sign in
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center">
            By signing in you agree to internal HRBP data handling policies.
          </p>
        </div>
      </div>
    </div>
  );
}
