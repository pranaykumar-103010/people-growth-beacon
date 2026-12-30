import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { MailCheck, Sparkles, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";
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

const MIN_PASSWORD = 8;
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
  if (/otp_expired/.test(p.get("error_code") ?? q.get("error_code") ?? "")) return "This confirmation link has expired or was already used. If you have confirmed your email, sign in below.";
  if (code === "access_denied") return "Microsoft sign-in was cancelled, or your IT team has not approved it yet.";
  return "Microsoft sign-in did not go through. Please try again.";
}

function LoginPage() {
  const { user, email, loading } = useAuth();
  const { restricted } = Route.useSearch();
  const [blocked, setBlocked] = useState<string | null>(restricted ? RESTRICTED : null);
  const [busy, setBusy] = useState(false);
  const [mail, setMail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [again, setAgain] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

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

  const show = (m: "in" | "up") => { setMode(m); setBlocked(null); setSentTo(null); setPassword(""); setAgain(""); };

  // The email link proves the address is theirs: access follows the email, so an unproven one must never get in.
  const signUp = async (e: FormEvent) => {
    e.preventDefault();
    const address = mail.trim().toLowerCase();
    if (!name.trim()) { setBlocked("Enter your full name."); return; }
    if (!isAllowedEmail(address)) { setBlocked("Use your @fieldassist.com work email."); return; }
    if (password.length < MIN_PASSWORD) { setBlocked(`Use a password of at least ${MIN_PASSWORD} characters.`); return; }
    if (password !== again) { setBlocked("The two passwords do not match."); return; }
    setBusy(true);
    setBlocked(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: address, password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/login` },
      });
      if (error) {
        console.error("[login]", error.code, error.message);
        setBlocked(/already registered/i.test(error.message) || error.code === "user_already_exists" ? "This email already has an account. Choose Sign in."
          : error.code === "email_address_not_authorized" || /sending confirmation|not authorized/i.test(error.message) ? "Your account was not created, because the confirmation email could not be sent. Ask your dashboard admin to add you."
          : error.code === "weak_password" ? "This password is too easy to guess. Use a longer one with letters, numbers and a symbol."
          : error.code === "signup_disabled" ? "New sign-ups are switched off. Ask your dashboard admin to add you."
          : error.status === 429 ? "Too many sign-ups just now. Wait an hour and try again."
          : /saving new user/i.test(error.message) ? RESTRICTED
          : "Sign-up did not go through. Please try again.");
      } else if (data.session) {
        return; // stay busy: the effect above opens the dashboard
      } else if (data.user && !data.user.identities?.length) {
        setBlocked("This email already has an account. Choose Sign in."); // how Supabase reports it, without an error
      } else {
        setSentTo(address);
        setPassword("");
        setAgain("");
      }
    } catch {
      setBlocked("The sign-in service could not be reached. Check your connection and try again.");
    }
    setBusy(false);
  };

  // Until IT approves Microsoft sign-in.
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
        : error.code === "email_not_confirmed" ? "Your email is not confirmed yet. Open the link in the confirmation email, then sign in."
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

  // Already signed in on this browser: straight to the dashboard, without a flash of the form.
  if (loading || (user && isAllowedEmail(email) && !busy)) {
    return <div className="min-h-screen grid place-items-center bg-background"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Opening" /></div>;
  }

  const up = mode === "up";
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
            <h2 className="font-display text-2xl">{up ? "Create your account" : "Sign in"}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {up ? "First time here? Use your @fieldassist.com work email." : "Use your @fieldassist.com work account."}
            </p>
          </div>

          <div role="group" aria-label="Sign in or sign up" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["in", "up"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} disabled={busy} onClick={() => show(m)}
                className={`h-9 rounded-md text-sm font-medium transition-colors ${mode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                {m === "in" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          {blocked && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 text-rag-red p-3 text-sm">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <span>{blocked}</span>
            </div>
          )}

          {sentTo ? (
            <div role="status" className="space-y-4">
              <div className="flex items-start gap-2 rounded-lg border border-border bg-muted p-3 text-sm">
                <MailCheck className="size-4 mt-0.5 flex-shrink-0" />
                <span>We sent a confirmation link to <b>{sentTo}</b>. Open it to finish. The dashboard then opens on its own. If it is not there, check your junk folder.</span>
              </div>
              <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => show("in")}>Back to sign in</Button>
            </div>
          ) : (
          <form onSubmit={up ? signUp : signInWithPassword} className="space-y-4" noValidate>
            {up && (
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" autoComplete="name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" autoComplete="username" autoFocus placeholder="name@fieldassist.com" className="h-11"
                value={mail} onChange={(e) => setMail(e.target.value)} disabled={busy} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete={up ? "new-password" : "current-password"} className="h-11"
                value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
              {up && <p className="text-xs text-muted-foreground">At least {MIN_PASSWORD} characters</p>}
            </div>
            {up && (
              <div className="space-y-2">
                <Label htmlFor="again">Confirm password</Label>
                <Input id="again" type="password" autoComplete="new-password" className="h-11" value={again} onChange={(e) => setAgain(e.target.value)} disabled={busy} />
              </div>
            )}
            <Button type="submit" disabled={busy || !mail.trim() || !password || (up && (!name.trim() || !again))} size="lg" className="w-full gap-2">
              {busy && <Loader2 className="size-4 animate-spin" />}
              {up ? "Create account" : "Sign in"}
            </Button>
          </form>
          )}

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
