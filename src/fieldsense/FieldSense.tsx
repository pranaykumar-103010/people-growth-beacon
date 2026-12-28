import { useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useEmployees } from "@/hooks/use-employees";
import { useOpenPositions } from "@/hooks/use-open-positions";
import { supabase } from "@/integrations/supabase/client";
import { moveEmployeeQuadrant } from "@/lib/employees.functions";
import { buildFieldSenseData, SEG_TO_QUADRANT, type ActionRow, type NoteRow, type PrivateRow } from "./adapter";
import { mountFieldSense, type FieldSenseHooks } from "./engine";
import logo from "./fieldassist-logo.png";

/** Tables that add detail but must never stop the page from opening. */
function useSideData(uid: string | undefined) {
  return useQuery({
    queryKey: ["fieldsense-side", uid ?? "anon"],
    enabled: !!uid,
    queryFn: async () => {
      const [dir, scopes, notes, actions, priv] = await Promise.all([
        supabase.from("employee_directory").select("email,display_name"),
        supabase.from("hrbp_scopes").select("user_email,department"),
        supabase.from("hrbp_notes").select("employee_id,note,created_at,author_id").order("created_at"),
        supabase.from("hrbp_actions").select("id,title,category,context,manager_email,status").order("created_at", { ascending: false }),
        supabase.from("employee_private" as never).select("*"),
      ]);
      [dir, scopes, notes, actions, priv].forEach((r) => { if (r.error) console.error("[FieldSense]", r.error.message); });
      return {
        directory: dir.data ?? [],
        scopes: scopes.data ?? [],
        notes: (notes.data ?? []) as NoteRow[],
        actions: (actions.data ?? []) as ActionRow[],
        priv: (priv.data ?? []) as unknown as PrivateRow[],
      };
    },
  });
}

function Notice({ title, text, onSignOut }: { title: string; text: string; onSignOut?: () => void }) {
  return (
    <div style={{ position: "relative", zIndex: 1, minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section className="card" style={{ maxWidth: 460 }}>
        <div className="ch"><div><h3>{title}</h3><p>{text}</p></div></div>
        {onSignOut && <button className="btn sm" onClick={onSignOut}>Sign out</button>}
      </section>
    </div>
  );
}

export function FieldSense() {
  const { user, email, role } = useAuth();
  const emp = useEmployees();
  const pos = useOpenPositions();
  const side = useSideData(user?.id);
  const qc = useQueryClient();
  const move = useServerFn(moveEmployeeQuadrant);

  const ready = !!user && !!email && role !== null && emp.isFetched && !pos.isLoading && side.isFetched;
  const failed = emp.source === "error";
  const data = useMemo(
    () => (ready && side.data && !failed
      ? buildFieldSenseData({ me: { uid: user!.id, email: email! }, role, employees: emp.data, positions: pos.data, ...side.data })
      : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, failed, emp.dataUpdatedAt, side.dataUpdatedAt, pos.data, role],
  );
  const empty = !!data && data.people.length === 0;
  const show = !!data && !empty;

  const signOut = async () => { await supabase.auth.signOut(); window.location.assign("/login"); };
  const refresh = () => { qc.invalidateQueries({ queryKey: ["employees"] }); qc.invalidateQueries({ queryKey: ["fieldsense-side"] }); };

  const hooks = useRef<FieldSenseHooks | null>(null);
  hooks.current = {
    nav: (path) => window.location.assign(path),
    signOut,
    setSegment: async (emp_id, seg) => { await move({ data: { emp_id, quadrant: SEG_TO_QUADRANT[seg] } }); refresh(); },
    addComment: async (employee_id, note) => {
      const { error } = await supabase.from("hrbp_notes").insert({ employee_id, note, author_id: user!.id });
      if (error) throw new Error(error.message);
    },
    addAction: async (a) => {
      const { data: row, error } = await supabase.from("hrbp_actions").insert({
        title: a.title, category: a.category, trigger_type: "manual", subject_emp_id: a.emp_id, subject_name: a.emp_name,
        manager_email: a.owner_email || null, assigned_hrbp: email, context: a.context, status: "open", created_by: email,
      }).select("id").single();
      if (error) throw new Error(error.message);
      return row.id;
    },
    doneAction: async (id) => {
      if (!id) throw new Error("this action is still being saved, try again in a moment");
      const { data: rows, error } = await supabase.from("hrbp_actions").update({ status: "done" }).eq("id", id).select("id");
      if (error) throw new Error(error.message);
      if (!rows?.length) throw new Error("only the person who created it or an admin can close it");
    },
  };

  const engine = useRef<ReturnType<typeof mountFieldSense> | null>(null);
  useEffect(() => {
    if (!data || !show) return;
    if (engine.current) { engine.current.update(data); return; }
    const h = () => hooks.current!;
    engine.current = mountFieldSense(data, {
      nav: (p) => h().nav(p), signOut: () => h().signOut(), setSegment: (a, b) => h().setSegment(a, b), addComment: (a, b) => h().addComment(a, b),
      addAction: (a) => h().addAction(a), doneAction: (id) => h().doneAction(id),
    }, logo);
  }, [data, show]);
  useEffect(() => () => { engine.current?.destroy(); engine.current = null; }, []);

  return (
    <>
      <div className="ambient" aria-hidden="true"><i /><i /><i /><i /></div>
      {!ready && <Notice title="FieldSense" text="Loading your data…" />}
      {ready && failed && <Notice title="Couldn't load the data" text={emp.sourceError ?? "The database did not respond. Refresh to try again."} onSignOut={signOut} />}
      {empty && <Notice title="Nothing to show yet" text="Your sign-in works, but no team records are visible to it. Ask your HRBP to check your access." onSignOut={signOut} />}
      <div id="app" />
      <div id="tip" className="tip" role="tooltip" hidden />
      <div id="toast" className="toast" role="status" hidden />
    </>
  );
}
