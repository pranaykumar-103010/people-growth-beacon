import { createFileRoute } from "@tanstack/react-router";

/** Called by Vercel on the schedule in vercel.json. Vercel sends CRON_SECRET with each call. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Route = (createFileRoute("/api/sync-sheet") as any)({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const { createHash, timingSafeEqual } = await import("node:crypto");
        const digest = (v: string) => createHash("sha256").update(v).digest();
        const secret = process.env.CRON_SECRET;
        if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return new Response("Unauthorized", { status: 401 });
        const { runSheetSync } = await import("@/lib/sheet-sync.server");
        try {
          const { changed } = await runSheetSync({ actor: "onedrive-sync" });
          return Response.json({ ok: true, changed });
        } catch (e) {
          console.error("[sync-sheet]", e instanceof Error ? e.message : e);
          return Response.json({ ok: false }, { status: 500 });
        }
      },
    },
  },
});
