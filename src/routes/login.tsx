import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sparkles, ShieldCheck, AlertTriangle, Loader2, MessageSquareText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { indianMobile } from "@/lib/phone";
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
const RESEND_AFTER = 60; // seconds; the sign-in service refuses a second code sooner than this

/** The sign-in service's errors in words a person can act on. */
function explain(e: { code?: string; status?: number }, step: "send" | "verify"): string {
  if (e.code === "over_sms_send_rate_limit") return "Too many codes have been requested. Wait a few minutes and try again.";
  if (e.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  if (e.code === "otp_expired" || (step === "verify" && e.status === 403)) return "That code is wrong or has expired. Check the latest message, or ask for a new code.";
  // The database refuses numbers that are not on record, and the service reports that as a server error.
  if (step === "send" && e.status === 500) return "No code was sent. Check your employee ID and mobile number. If they are right, ask your HRBP to update your number.";
  if (step === "send") return "The code could not be sent. Try again in a minute, or contact your HRBP if it keeps happening.";
  return "Sign-in did not go through. Check your connection and try again.";
}

function LoginPage() {
  const { user, allowed, loading } = useAuth();
  const { restricted } = Route.useSearch();
  const [blocked, setBlocked] = useState<string | null>(restricted ? RESTRICTED : null);
  const [busy, setBusy] = useState(false);
  const [empId, setEmpId] = useState("");
  const [mobile, setMobile] = useState("");
  const checking = useRef(false); // the code was accepted, the employee ID is still being checked
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => { if (sentTo) codeRef.current?.focus(); }, [sentTo]);

  // Someone who is already signed in goes straight to the dashboard.
  useEffect(() => {
    if (loading || !user || checking.current) return;
    if (allowed) window.location.replace("/");
    else supabase.auth.signOut().then(() => setBlocked(RESTRICTED));
  }, [user, allowed, loading]);

  const sendCode = async (to: string) => {
    setBusy(true);
    setBlocked(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: `+${to}` });
      if (error) { setBlocked(explain(error, "send")); return; }
      setSentTo(to);
      setCode("");
      setWait(RESEND_AFTER);
    } catch {
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitDetails = (e: FormEvent) => {
    e.preventDefault();
    const to = indianMobile(mobile);
    if (!empId.trim()) { setBlocked("Enter your employee ID."); return; }
    if (!to) { setBlocked("Enter your 10-digit mobile number."); return; }
    void sendCode(to);
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!sentTo) return;
    setBusy(true);
    setBlocked(null);
    try {
      checking.current = true;
      const { error } = await supabase.auth.verifyOtp({ phone: `+${sentTo}`, token: code, type: "sms" });
      if (error) setBlocked(explain(error, "verify"));
      else {
        const { data: mine, error: failed } = await supabase.rpc("is_my_employee_id", { _emp_id: empId });
        if (mine) { window.location.replace("/"); return; }
        await supabase.auth.signOut({ scope: "local" });
        setSentTo(null);
        setCode("");
        setBlocked(failed ? "Sign-in did not go through. Please try again." : "That employee ID and mobile number don't match our records. Check both, or ask your HRBP to update them.");
      }
    } catch {
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
    }
    checking.current = false;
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
              {sentTo ? <>Enter the code we sent by SMS to <b className="text-foreground whitespace-nowrap">+91 {sentTo.slice(2)}</b>.</> : "Enter your employee ID and mobile number. We will send you a sign-in code by SMS."}
            </p>
          </div>

          {blocked && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 text-rag-red p-3 text-sm">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <span>{blocked}</span>
            </div>
          )}

          {!sentTo ? (
            <form onSubmit={submitDetails} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="emp-id">Employee ID</Label>
                <Input id="emp-id" autoComplete="username" autoCapitalize="characters" autoFocus placeholder="F2K0000" className="h-11"
                  value={empId} onChange={(e) => setEmpId(e.target.value)} disabled={busy} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile number</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground" aria-hidden>+91</span>
                  <Input id="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" className="h-11"
                    value={mobile} onChange={(e) => setMobile(e.target.value)} disabled={busy} />
                </div>
              </div>
              <Button type="submit" disabled={busy || !empId.trim() || !mobile.trim()} size="lg" className="w-full gap-2">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <MessageSquareText className="size-4" />}
                Send code
              </Button>
            </form>
          ) : (
            <form onSubmit={submitCode} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="code">Sign-in code</Label>
                <Input id="code" ref={codeRef} inputMode="numeric" autoComplete="one-time-code" maxLength={10} className="h-11 text-center text-lg tracking-[0.4em]"
                  value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} disabled={busy} />
              </div>
              <Button type="submit" disabled={busy || code.length < 6} size="lg" className="w-full gap-2">
                {busy && <Loader2 className="size-4 animate-spin" />}
                Sign in
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button type="button" className="text-muted-foreground hover:underline" disabled={busy}
                  onClick={() => { setSentTo(null); setCode(""); setBlocked(null); }}>Change details</button>
                <button type="button" className="text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" disabled={busy || wait > 0}
                  onClick={() => void sendCode(sentTo)}>{wait > 0 ? `Resend in ${wait}s` : "Resend code"}</button>
              </div>
              <p className="text-xs text-muted-foreground">No message? Check that this is the number your HRBP has for you.</p>
            </form>
          )}

          <p className="text-xs text-muted-foreground text-center">
            By signing in you agree to internal HRBP data handling policies.
          </p>
        </div>
      </div>
    </div>
  );
}
