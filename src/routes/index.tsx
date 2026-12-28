import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { isAllowedEmail } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import { FieldSense } from "@/fieldsense/FieldSense";
import fieldSenseCss from "../fieldsense/fieldsense.css?url";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
  head: () => ({
    meta: [
      { title: "FieldSense" },
      { name: "description", content: "FieldSense people signals for CXOs, managers and HRBPs at FieldAssist." },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap" },
      { rel: "stylesheet", href: fieldSenseCss },
    ],
  }),
});

function Home() {
  const { user, email, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    // Full page loads on purpose: this page and the sign-in page use different stylesheets.
    if (!user) {
      // Set by the small script in __root.tsx when the sign-in service sends back an error.
      const refused = document.documentElement.dataset.signinRefused === "1";
      window.location.replace(refused ? "/login?restricted=1" : "/login");
      return;
    }
    if (!isAllowedEmail(email)) {
      supabase.auth.signOut().then(() => window.location.replace("/login?restricted=1"));
    }
  }, [user, email, loading]);
  if (loading || !user || !isAllowedEmail(email)) return null;
  return <FieldSense />;
}
