import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail, type AppRole } from "@/lib/types";

export type AuthState = {
  user: { id: string; email: string } | null;
  email: string | null;
  /** False when the account belongs to nobody who may use the dashboard. */
  allowed: boolean;
  role: AppRole | null;
  isAdmin: boolean;
  isManagerTier: boolean; // any non-admin role that can export team data
  loading: boolean;
};

export function useAuth(): AuthState {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let latest = 0; // a slow answer for an earlier session must not overwrite a newer one
    const apply = async (session: Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]) => {
      if (!active) return;
      const turn = ++latest;
      if (!session?.user) { setUser(null); setRole(null); setLoading(false); return; }
      let email = session.user.email ?? "";
      let ok = isAllowedEmail(email);
      if (session.user.phone) {
        // Mobile sign-in: the database says which employee the number belongs to.
        const { data: mine, error } = await supabase.rpc("current_user_email");
        if (!active || turn !== latest) return;
        if (error) console.error("[useAuth]", error.message);
        email = mine ?? "";
        ok = !!error || !!mine; // a failed request is not a reason to sign someone out
      }
      setUser({ id: session.user.id, email });
      setAllowed(ok);
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle();
      if (!active || turn !== latest) return;
      setRole((data?.role as AppRole) ?? "manager");
      setLoading(false);
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => apply(session));
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  return {
    user,
    email: user?.email ?? null,
    allowed,
    role,
    isAdmin: role === "hrbp_admin",
    isManagerTier: role !== null && role !== "hrbp_admin",
    loading,
  };
}
