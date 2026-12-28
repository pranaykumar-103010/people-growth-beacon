import { supabase } from "../supabase/client";

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (
      provider: "google" | "apple" | "microsoft" | "lovable",
      opts?: SignInOptions
    ) => {
      // Supabase calls Microsoft "azure"; it needs the email scope to return an address.
      const targetProvider = provider === "microsoft" ? "azure" : provider === "lovable" ? "google" : provider;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: targetProvider,
        options: {
          redirectTo: opts?.redirect_uri || `${window.location.origin}/`,
          scopes: targetProvider === "azure" ? "email" : undefined,
          queryParams: opts?.extraParams,
        },
      });

      if (error) {
        console.error("Supabase OAuth error:", error.message);
        return { error, redirected: false };
      }

      return { error: null, redirected: true, data };
    },
  },
};
