import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sparkles, ShieldCheck, AlertTriangle, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isAllowedEmail, isLoginEmail } from "@/lib/types";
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

const RESTRICTED = "Access Restricted. Please sign in with your @fieldassist.com email address.";
const RESEND_AFTER = 60; // seconds; the sign-in service refuses a second code sooner than this

/** The sign-in service's errors in words a person can act on. */
function explain(e: { code?: string; status?: number; message: string }, step: "send" | "verify"): string {
  if (e.code === "over_email_send_rate_limit") return "Too many codes have been requested. Wait a few minutes and try again.";
  if (e.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  if (e.code === "otp_expired" || (step === "verify" && e.status === 403)) return "That code is wrong or has expired. Check the latest email, or ask for a new code.";
  if (step === "send") return "The code could not be sent. Try again in a minute, or contact your HRBP if it keeps happening.";
  return "Sign-in did not go through. Check your connection and try again.";
}

function LoginPage() {
  const { user, email } = useAuth();
  const { restricted } = Route.useSearch();
  const [blocked, setBlocked] = useState<string | null>(restricted ? RESTRICTED : null);
  const [busy, setBusy] = useState(false);
  const [address, setAddress] = useState("");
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

  // Domain wall — if a session exists but the email is not allowed, sign out
  useEffect(() => {
    if (!user) return;
    if (!isAllowedEmail(email)) {
      supabase.auth.signOut().then(() => {
        setBlocked(RESTRICTED);
      });
    } else {
      window.location.replace("/");
    }
  }, [user, email]);

  const sendCode = async (to: string) => {
    setBusy(true);
    setBlocked(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: to });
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

  const submitEmail = (e: FormEvent) => {
    e.preventDefault();
    const to = address.trim().toLowerCase();
    if (!isLoginEmail(to)) { setBlocked("Enter your @fieldassist.com email address."); return; }
    void sendCode(to);
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!sentTo) return;
    setBusy(true);
    setBlocked(null);
    try {
      const { error } = await supabase.auth.verifyOtp({ email: sentTo, token: code, type: "email" });
      if (!error) return; // stay busy: the effect above opens the dashboard
      setBlocked(explain(error, "verify"));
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
          Restricted to <code className="text-sidebar-foreground">@fieldassist.com</code>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="font-display text-2xl">Sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {sentTo ? <>Enter the code we emailed to <b className="text-foreground break-all">{sentTo}</b>.</> : "Enter your FieldAssist email address and we will send you a sign-in code."}
            </p>
          </div>

          {blocked && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 text-rag-red p-3 text-sm">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <span>{blocked}</span>
            </div>
          )}

          {!sentTo ? (
            <form onSubmit={submitEmail} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email">Work email</Label>
                <Input id="email" type="email" autoComplete="email" autoFocus placeholder="name@fieldassist.com" className="h-11"
                  value={address} onChange={(e) => setAddress(e.target.value)} disabled={busy} />
              </div>
              <Button type="submit" disabled={busy || !address.trim()} size="lg" className="w-full gap-2">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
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
                  onClick={() => { setSentTo(null); setCode(""); setBlocked(null); }}>Use a different email</button>
                <button type="button" className="text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" disabled={busy || wait > 0}
                  onClick={() => void sendCode(sentTo)}>{wait > 0 ? `Resend in ${wait}s` : "Resend code"}</button>
              </div>
              <p className="text-xs text-muted-foreground">No email? Check your spam folder.</p>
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
