import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AppShell } from "@/components/layout/AppShell";
import { isAllowedEmail } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ScopeProvider } from "@/lib/scope";
import appCss from "../styles.css?url";

export const Route = createFileRoute("/_app")({
  ssr: false,
  // The app-wide stylesheet stays off the FieldSense page, which brings its own.
  head: () => ({
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" },
    ],
  }),
  component: AppLayout,
});

function AppLayout() {
  const { user, email, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/login" }); return; }
    if (!isAllowedEmail(email)) {
      supabase.auth.signOut().then(() => navigate({ to: "/login", search: { restricted: "1" } as never }));
    }
  }, [user, email, loading, navigate]);

  if (loading || !user) return null;
  return (
    <ScopeProvider>
      <AppShell><ErrorBoundary label="app-route"><Outlet /></ErrorBoundary></AppShell>
    </ScopeProvider>
  );
}
