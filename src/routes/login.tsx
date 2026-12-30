import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Sparkles, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isAllowedEmail } from "@/lib/types";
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

const RESTRICTED = "This account can't open the dashboard. Sign in with your @fieldassist.com work account.";

/** Microsoft sends people back here with the reason in the address when sign-in fails. */
function returnedError(): string | null {
  if (typeof window === "undefined") return null;
  const p = new URLSearchParams(window.location.hash.slice(1));
  const q = new URLSearchParams(window.location.search);
  const code = p.get("error") ?? q.get("error");
  if (!code) return null;
  const detail = p.get("error_description") ?? q.get("error_description") ?? "";
  console.error("[login]", code, detail);
  if (/saving new user/i.test(detail)) return RESTRICTED; // the database refuses other addresses
  if (code === "access_denied") return "Microsoft sign-in was cancelled, or your IT team has not approved it yet.";
  return "Microsoft sign-in did not go through. Please try again.";
}

function LoginPage() {
  const { user, email } = useAuth();
  const { restricted } = Route.useSearch();
  const [blocked, setBlocked] = useState<string | null>(restricted ? RESTRICTED : null);
  const [busy, setBusy] = useState(false);
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    const e = returnedError();
    if (!e) return;
    setBlocked(e);
    window.history.replaceState(null, "", "/login"); // so a refresh doesn't repeat it
  }, []);
  // Coming back with the browser's Back button must not leave the button stuck.
  useEffect(() => {
    const again = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", again);
    return () => window.removeEventListener("pageshow", again);
  }, []);

  // Opens the dashboard once signed in.
  useEffect(() => {
    if (!user) return;
    if (isAllowedEmail(email)) window.location.replace("/");
    else supabase.auth.signOut().then(() => setBlocked(RESTRICTED));
  }, [user, email]);

  // For the demo, until IT approves Microsoft sign-in. Accounts are created by hand in Supabase.
  const signInWithPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAllowedEmail(mail.trim())) { setBlocked("Use your @fieldassist.com work email."); return; }
    setBusy(true);
    setBlocked(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: mail.trim().toLowerCase(), password });
      if (!error) return; // stay busy: the effect above opens the dashboard
      console.error("[login]", error.message);
      setBlocked(error.code === "invalid_credentials" || /invalid login/i.test(error.message) ? "The email or password is wrong."
        : error.code === "email_not_confirmed" ? "This account is not confirmed yet. Confirm it in Supabase, then try again."
        : error.status === 429 ? "Too many attempts. Wait a few minutes and try again."
        : "Sign-in did not go through. Check your connection and try again.");
    } catch {
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
    }
    setBusy(false);
  };

  const signIn = async () => {
    setBusy(true);
    setBlocked(null);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "azure",
        options: { scopes: "email", redirectTo: `${window.location.origin}/login`, queryParams: { prompt: "select_account", domain_hint: "fieldassist.com" }, skipBrowserRedirect: true },
      });
      if (error || !data.url) throw error ?? new Error("no address returned");
      // Without this check, a provider that is switched off shows people a page of raw code.
      const probe = await fetch(new URL("settings", data.url), { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } });
      const settings = (await probe.json()) as { external?: { azure?: boolean } };
      if (settings.external?.azure === false) { setBlocked("Microsoft sign-in is not switched on yet."); setBusy(false); return; }
      window.location.assign(data.url); // stay busy while the browser leaves
    } catch (e) {
      console.error("[login]", e);
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
      setBusy(false);
    }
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
              Use your @fieldassist.com work account.
            </p>
          </div>

          {blocked && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 text-rag-red p-3 text-sm">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <span>{blocked}</span>
            </div>
          )}

          <form onSubmit={signInWithPassword} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" autoComplete="username" autoFocus placeholder="name@fieldassist.com" className="h-11"
                value={mail} onChange={(e) => setMail(e.target.value)} disabled={busy} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="current-password" className="h-11"
                value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
            </div>
            <Button type="submit" disabled={busy || !mail.trim() || !password} size="lg" className="w-full gap-2">
              {busy && <Loader2 className="size-4 animate-spin" />}
              Sign in
            </Button>
          </form>

          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>

          <Button onClick={signIn} disabled={busy} variant="outline" size="lg" className="w-full gap-2">
            <svg viewBox="0 0 21 21" className="size-4" aria-hidden>
              <path fill="#f25022" d="M1 1h9v9H1z" /><path fill="#7fba00" d="M11 1h9v9h-9z" /><path fill="#00a4ef" d="M1 11h9v9H1z" /><path fill="#ffb900" d="M11 11h9v9h-9z" />
            </svg>
            Sign in with Microsoft
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            By signing in you agree to internal HRBP data handling policies.
          </p>
        </div>
      </div>
    </div>
  );
}
