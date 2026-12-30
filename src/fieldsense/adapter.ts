// Turns database rows into the shape the FieldSense screens read.
// Rule: a field that is not in the database is left undefined. It is never estimated.
import type { Employee, AppRole } from "@/lib/types";
import { nameFromEmail } from "@/lib/scope";
import type { OpenPosition } from "@/hooks/use-open-positions";

const DAY = 864e5;
const lc = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();

/** HRBP per department. Anything not listed falls back to the hrbp_scopes table. */
const HRBP_BY_DEPARTMENT: Record<string, string> = {
  Technology: "pranay.kumar@flick2know.com",
};

/** Saved 9-box quadrant name <-> FieldSense segment (performance + potential). */
const QUADRANT_TO_SEG: Record<string, string> = {
  Star: "HH", "High Performer": "HM", Risk: "HL",
  "Key Player": "MH", "Core Player": "MM", "Solid Performer": "ML",
  "Question Mark": "LH", Inconsistent: "LM", Iceberg: "LL",
};
export const SEG_TO_QUADRANT = Object.fromEntries(Object.entries(QUADRANT_TO_SEG).map(([q, s]) => [s, q]));

const READINESS: Record<string, string> = { ready_now: "now", ready_1y: "1y", ready_2y: "2y", ic_track: "ic" };
const RAG: Record<string, "r" | "a" | "g"> = { red: "r", amber: "a", green: "g" };

export type FsPerson = {
  id: string; name: string; email: string; title: string; level: string; box: string; fn: string; mgr: string; stub?: boolean;
  joined: number; tenure?: number; rat: (number | undefined)[]; potN?: number; risk?: number; ragDb?: "r" | "a" | "g"; seg?: string;
  fr?: "High" | "Low"; prevRating?: number;
  drivers: string[]; crit: boolean; succ?: string; succNotes?: string; growth: boolean; growthPlan?: string; promoM?: number; promoted: boolean; prevLevel?: string;
  ramp?: string; loc?: string; note?: string; work: string;
  goalOn: Record<string, boolean>; revOn: Record<string, boolean>;
  hist: { cy: string; r: number; ann?: boolean }[];
  roadmap: { next: string; when: string; focus: string[] } | null;
  // No source yet, so the adapter never sets these. The screens already read them; only the preview fills them.
  compa?: number; leave?: number; over?: number; recog?: number; mgrChg?: number;
};
export type FsBox = {
  id: string; n: string; cxo: string; owner: string; hrbp: string; fn: string;
  // no source yet, filled only in the preview
  margin?: number; rev?: number; energy?: number; target?: number; rank?: number; compa?: number;
};
/** A nudge is an action of kind "Nudge"; toMe marks the ones addressed to the person signed in. */
export type FsAction = { id?: string; kind: string; target: string; owner: string; due: string; st: string; toMe?: boolean; note?: string };
export type FsComment = { who: string; t: string; m: string };
export type FsRole = "admin" | "cxo" | "mgr" | "hrbp";

export type FieldSenseData = {
  me: { uid: string; name: string; email: string };
  cycles: { now: string; prev: string };
  role: FsRole;
  canEdit: boolean;
  emails: Record<string, string>;
  defaults: { cxo: string; mgr: string; hrbp: string };
  cxos: { n: string; t: string; fn: string }[];
  boxes: FsBox[];
  extraBoxes: FsBox[];
  hrbps: string[];
  people: FsPerson[];
  stubs: FsPerson[];
  exits: { name: string; box: string; tenM?: number; crit: boolean; hipo: boolean; theme: string; when: Date }[];
  hires: { box: string; fn: string; pos: string; st: string; days: number }[];
  comments: Record<string, FsComment[]>;
  actions: FsAction[];
  /** Only the preview fills this: emp ids per month and risk type. The database keeps no such history. */
  riskHistory?: Record<string, Record<string, string[]>>;
};

export type PrivateRow = { emp_id: string; hrbp_rag: string | null; flight_risk: string | null; remarks: string | null; action_taken: string | null; action_status: string | null; last_connect: string | null; leaving_first_thought: string | null; leaving_trigger: string | null; leaving_could_have_changed: string | null };
export type NoteRow = { employee_id: string; note: string; created_at: string; author_id: string };
export type ActionRow = { id: string; title: string; category: string; context: string | null; manager_email: string | null; status: string };

type Input = {
  me: { uid: string; email: string };
  role: AppRole | null;
  employees: Employee[];
  positions: OpenPosition[];
  directory: { email: string; display_name: string }[];
  scopes: { user_email: string; department: string }[];
  notes: NoteRow[];
  actions: ActionRow[];
  priv: PrivateRow[];
};

function mostCommon(values: string[]): string {
  const c = new Map<string, number>();
  values.filter(Boolean).forEach((v) => c.set(v, (c.get(v) ?? 0) + 1));
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "";
}
const num = (v: unknown) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? undefined : Number(v));
const dayDiff = (iso: string, today: Date) => Math.floor((today.getTime() - new Date(iso).getTime()) / DAY);

export function buildFieldSenseData(input: Input): FieldSenseData {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Sign-in may still use the old company domain; the records use the new one.
  const myEmail = input.employees.some((e) => e.sheet_synced_at) ? lc(input.me.email).replace(/@(flick2know\.com|fieldassist\.in)$/, "@fieldassist.com") : lc(input.me.email);
  const priv = new Map(input.priv.map((p) => [p.emp_id, p]));
  const unrated = (e: Employee, f: string) => !!e.unrated_fields?.includes(f);
  const isAdmin = input.role === "hrbp_admin";
  // People never open their own risk record from here; only an admin's own row is kept.
  const rows = input.employees.filter((e) => isAdmin || lc(e.email) !== myEmail);

  // ---- one display name per email, unique across the organisation ----
  const label = new Map<string, string>();
  input.directory.forEach((d) => label.set(lc(d.email), d.display_name.trim()));
  rows.forEach((e) => e.email && label.set(lc(e.email), e.name.trim()));
  const taken = new Map<string, string>(); // name -> email or emp_id
  const claim = (name: string, key: string) => {
    let n = name;
    if (taken.has(n) && taken.get(n) !== key) n = `${name} (${key.split("@")[0]})`;
    taken.set(n, key);
    return n;
  };
  const byEmail = new Map<string, string>();
  const rowName = new Map<string, string>();
  rows.forEach((e) => {
    const key = lc(e.email) || e.emp_id;
    const n = claim(e.name.trim(), key);
    rowName.set(e.emp_id, n);
    if (e.email) byEmail.set(lc(e.email), n);
  });
  const nameOf = (email: string | null | undefined): string => {
    const k = lc(email);
    if (!k) return "";
    if (!byEmail.has(k)) byEmail.set(k, claim(label.get(k) ?? nameFromEmail(k), k));
    return byEmail.get(k)!;
  };

  const current = rows.filter((e) => e.active && !e.exit_date);
  const left = rows.filter((e) => e.exit_date && dayDiff(e.exit_date, today) <= 365 && dayDiff(e.exit_date, today) >= 0);

  // ---- boxes: from the employee sheet, otherwise the sub-vertical ----
  const boxOf = (e: Employee) => (e.box_name ? `box|${e.box_name}` : boxId(e.department, e.sub_vertical));
  const noneSet = (v: string) => (v && !v.startsWith("unassigned@") ? v : "");
  const boxId = (dept: string, sub: string | null) => `${dept}|${sub?.trim() || "No box set"}`;
  const groups = new Map<string, Employee[]>();
  current.forEach((e) => {
    const id = boxOf(e);
    groups.set(id, [...(groups.get(id) ?? []), e]);
  });
  const heads = new Set(rows.map((e) => lc(e.function_head_email)).filter(Boolean));
  const hrbpOf = (dept: string) => {
    const scoped = input.scopes.find((s) => s.department === dept && !heads.has(lc(s.user_email)));
    return nameOf(HRBP_BY_DEPARTMENT[dept] ?? scoped?.user_email) || "Unassigned";
  };
  const subNames = [...groups.keys()].map((k) => k.split("|")[1]);
  const makeBox = (id: string, list: Employee[]): FsBox => {
    const [kind, sub] = id.split("|");
    const fn = kind === "box" ? mostCommon(list.map((e) => e.department)) : kind;
    return {
      id, fn, n: subNames.filter((x) => x === sub).length > 1 ? `${sub} (${fn})` : sub,
      owner: nameOf(kind === "box" ? mostCommon(list.map((e) => lc(e.box_owner_email))) : mostCommon(list.map((e) => noneSet(lc(e.manager_email))))) || "–",
      cxo: nameOf(mostCommon(list.map((e) => lc(e.function_head_email)))) || "Unassigned",
      hrbp: nameOf(mostCommon(list.map((e) => lc(e.box_hrbp_email))) || mostCommon(list.map((e) => lc(e.hrbp_email)))) || (list.some((e) => e.sheet_synced_at) ? "Unassigned" : hrbpOf(fn)),
    };
  };
  const boxes = [...groups.entries()].map(([id, list]) => makeBox(id, list))
    .sort((a, b) => (groups.get(b.id)!.length - groups.get(a.id)!.length) || a.n.localeCompare(b.n));

  // ---- people ----
  const people: FsPerson[] = current.map((e) => {
    const joined = Math.max(0, dayDiff(e.joining_date, today));
    const h2 = unrated(e, "h2_rating") ? undefined : num(e.h2_rating);
    const annual = unrated(e, "annual_rating") ? undefined : num(e.annual_rating);
    const h1 = num(e.h1_2026_rating);
    // Once the sheet is in, H1 2026 is the latest rating and H2 is the one before it.
    const latest = e.sheet_synced_at ? h1 : annual;
    const pot = unrated(e, "potential_rating") ? undefined : num(e.potential_rating);
    const p = priv.get(e.emp_id);
    const record = [e.hrbp_insights, p?.remarks && `Remarks: ${p.remarks}`, p?.action_taken && `Action taken: ${p.action_taken}`, p?.action_status && `Status: ${p.action_status}`, p?.last_connect && `Last connect: ${p.last_connect}`,
      p?.leaving_first_thought && `First thought about leaving: ${p.leaving_first_thought}`, p?.leaving_trigger && `What triggered it: ${p.leaving_trigger}`, p?.leaving_could_have_changed && `What could have changed it: ${p.leaving_could_have_changed}`]
      .map((x) => x?.trim()).filter(Boolean).join("\n\n");
    const promo = e.promotion_effective_date ? Math.floor(dayDiff(e.promotion_effective_date, today) / 30.44) : undefined;
    const njRisk = num(e.new_joiner_risk_score);
    const path = e.future_career_path?.trim() || undefined;
    const readiness = e.leadership_readiness ? READINESS[e.leadership_readiness] : undefined;
    return {
      id: e.emp_id, name: rowName.get(e.emp_id)!, email: lc(e.email), title: e.job_title?.trim() || "Role not set", level: e.level?.trim().toUpperCase() || "–",
      box: boxOf(e), fn: e.department, mgr: nameOf(noneSet(lc(e.manager_email))),
      joined, tenure: +(joined / 365.25).toFixed(1), rat: [undefined, undefined, h2, latest], prevRating: e.sheet_synced_at ? h2 : undefined, potN: pot,
      risk: unrated(e, "attrition_risk") ? undefined : num(e.attrition_risk), fr: p?.flight_risk === "yes" ? "High" : p?.flight_risk === "no" ? "Low" : undefined,
      ragDb: p?.hrbp_rag ? RAG[p.hrbp_rag] : unrated(e, "attrition_risk") ? undefined : RAG[e.rag_status],
      // A box someone chose by hand always wins; otherwise the latest rating and potential decide.
      seg: e.nine_box_override ? QUADRANT_TO_SEG[e.nine_box_override] : pot === undefined || h1 !== undefined ? undefined : QUADRANT_TO_SEG[e.nine_box_quadrant] ?? "MM",
      drivers: e.flight_risk_drivers ?? [], crit: !!e.is_critical_role, succ: readiness, succNotes: e.succession_notes?.trim() || undefined,
      growth: !!path, growthPlan: path, promoM: promo, promoted: promo !== undefined && promo >= 0 && promo <= 12, prevLevel: e.previous_level?.trim() || undefined,
      ramp: joined < 120 && njRisk !== undefined ? (njRisk >= 50 ? "behind" : "on track") : undefined,
      loc: e.location ?? undefined, note: record || undefined, work: /notice|resigned/i.test(e.job_status ?? "") ? "Serving notice" : "Active", goalOn: {}, revOn: {},
      hist: [
        ...(h2 !== undefined ? [{ cy: "H2", r: h2 }] : []),
        ...(annual !== undefined && !e.sheet_synced_at ? [{ cy: "Annual", r: annual, ann: true }] : []),
        ...(h1 !== undefined ? [{ cy: "H1 2026", r: h1 }] : []),
      ],
      roadmap: {
        next: path ?? "No career path on record",
        when: readiness === "ic" ? "Individual contributor track" : readiness ? `Leadership: ${{ now: "ready now", "1y": "ready in 1 year", "2y": "ready in 2 years" }[readiness]}` : "",
        focus: e.ai_recommended_actions ?? [],
      },
    };
  });

  // ---- managers who lead people but have no row of their own ----
  const inTable = new Set(people.map((p) => p.name));
  const stubs: FsPerson[] = [];
  const addStub = (name: string, email: string, mgr: string, box: string, fn: string) => {
    if (!name || email.startsWith("unassigned@") || inTable.has(name) || stubs.some((s) => s.name === name)) return;
    stubs.push({
      id: `mgr:${email}`, name, email, title: "Manager", level: "–", box, fn, mgr: mgr === name ? "" : mgr, stub: true, joined: 0,
      rat: [undefined, undefined, undefined, undefined], drivers: [], crit: false, growth: false, promoted: false, work: "Active", goalOn: {}, revOn: {}, hist: [], roadmap: null,
    });
  };
  const teams = new Map<string, Employee[]>();
  current.forEach((e) => teams.set(lc(e.manager_email), [...(teams.get(lc(e.manager_email)) ?? []), e]));
  teams.forEach((team, email) => {
    const box = mostCommon(team.map(boxOf));
    addStub(nameOf(email), email, nameOf(mostCommon(team.map((e) => lc(e.rollup_manager_email)))), box, team[0].department);
  });
  // roll-up managers and function heads who have no direct reports in the table
  current.forEach((e) => {
    const box = boxOf(e);
    const head = nameOf(e.function_head_email);
    if (e.rollup_manager_email) addStub(nameOf(e.rollup_manager_email), lc(e.rollup_manager_email), head, box, e.department);
    if (e.function_head_email) addStub(head, lc(e.function_head_email), "", box, e.department);
  });

  const cxos = [...new Set(boxes.map((b) => b.cxo))].filter((n) => n !== "Unassigned")
    .map((n) => ({ n, t: "", fn: [...new Set(boxes.filter((b) => b.cxo === n).map((b) => b.fn))].join(", ") }));

  // ---- open positions; a team with no people yet still needs a name ----
  const extraBoxes: FsBox[] = [];
  const hires = input.positions.filter((p) => p.status === "open").map((p) => {
    const id = boxId(p.department, p.sub_vertical);
    if (!groups.has(id) && !extraBoxes.some((b) => b.id === id)) {
      extraBoxes.push({ id, n: p.sub_vertical?.trim() || p.department, fn: p.department, cxo: "", owner: nameOf(p.hiring_manager_email) || "–", hrbp: hrbpOf(p.department) });
    }
    return { box: id, fn: p.department, pos: `${p.title}${p.level ? ` (${p.level})` : ""}`, st: "Open", days: Math.max(0, dayDiff(p.opened_on, today)) };
  });

  const exits = left.map((e) => {
    const id = boxOf(e);
    if (!groups.has(id) && !extraBoxes.some((b) => b.id === id)) extraBoxes.push(makeBox(id, [e]));
    return {
      name: rowName.get(e.emp_id)!, box: id, tenM: Math.max(0, Math.floor((new Date(e.exit_date!).getTime() - new Date(e.joining_date).getTime()) / DAY / 30.44)),
      crit: !!e.is_critical_role, hipo: !unrated(e, "potential_rating") && Number(e.potential_rating) >= 3.5 && Number(e.h1_2026_rating ?? e.annual_rating) >= 3.5,
      theme: e.resignation_type ? e.resignation_type : e.sheet_synced_at ? "Not recorded" : e.exit_type === "regrettable" ? "Regrettable" : e.exit_type === "non_regrettable" ? "Non-regrettable" : "Not recorded", when: new Date(e.exit_date!),
    };
  });

  // ---- who is looking ----
  const myName = nameOf(myEmail);
  const myPeople = rows.some((e) => lc(e.hrbp_email) === myEmail || lc(e.box_hrbp_email) === myEmail);
  const myScopes = input.scopes.filter((s) => lc(s.user_email) === myEmail);
  const role: FsRole = isAdmin ? "admin"
    : cxos.some((c) => c.n === myName) ? "cxo"
    : myScopes.length || myPeople ? "hrbp"
    : "mgr";
  // The database already limits an HRBP to their own people, so every box they receive is theirs.
  if (role === "hrbp" && myPeople) boxes.forEach((b) => { b.hrbp = myName; });
  else if (role === "hrbp") boxes.forEach((b) => { if (myScopes.some((s) => s.department === b.fn)) b.hrbp = myName; });
  const hrbps = [...new Set(boxes.map((b) => b.hrbp))].filter((n) => n !== "Unassigned");

  const reach = (name: string) => {
    const seen = new Set([name]); const q = [name]; let n = 0;
    while (q.length) { const x = q.shift()!; [...people, ...stubs].forEach((p) => { if (p.mgr === x && !seen.has(p.name)) { seen.add(p.name); q.push(p.name); if (!p.stub) n++; } }); }
    return n;
  };
  const managers = [...new Set(people.map((p) => p.mgr))].filter((n) => n && !cxos.some((c) => c.n === n)).sort((a, b) => reach(b) - reach(a) || a.localeCompare(b));

  const comments: Record<string, FsComment[]> = {};
  input.notes.forEach((n) => {
    (comments[n.employee_id] ??= []).push({ who: n.author_id === input.me.uid ? myName : "HRBP", t: new Date(n.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), m: n.note });
  });

  return {
    me: { uid: input.me.uid, name: myName, email: myEmail },
    cycles: input.employees.some((e) => e.sheet_synced_at) ? { now: "H1 2026", prev: "H2" } : { now: "Annual", prev: "H2" },
    role, canEdit: isAdmin,
    emails: Object.fromEntries([...byEmail.entries()].map(([e, n]) => [n, e])),
    defaults: {
      cxo: role === "cxo" ? myName : cxos[0]?.n ?? "All",
      mgr: role === "mgr" ? myName : managers[0] ?? "",
      hrbp: role === "hrbp" ? myName : hrbps.includes(myName) ? myName : hrbps[0] ?? "",
    },
    cxos, boxes, extraBoxes, hrbps, people, stubs, exits, hires, comments,
    actions: input.actions.map((a) => ({
      id: a.id, kind: a.category, target: a.title.startsWith(`${a.category}: `) ? a.title.slice(a.category.length + 2) : a.title,
      owner: a.context?.match(/^Owner (.+?) · due /)?.[1] ?? (nameOf(a.manager_email) || "–"), due: a.context?.match(/ · due (.+)$/)?.[1] ?? "",
      st: a.status === "done" ? "Done" : "Open",
      ...(a.category === "Nudge" ? { toMe: !!myEmail && lc(a.manager_email) === myEmail, note: a.context ?? "" } : {}),
    })),
  };
}
