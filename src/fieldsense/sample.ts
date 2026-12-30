// Invented people for /preview. No real employee data belongs in this file.
import type { Employee } from "@/lib/types";
import type { OpenPosition } from "@/hooks/use-open-positions";
import { buildFieldSenseData, type FieldSenseData, type PrivateRow } from "./adapter";

const FIRST = ["Aarini", "Bhuvan", "Charvi", "Devrat", "Eshani", "Falgun", "Gitali", "Hridaan", "Ishira", "Jivika", "Kavish", "Lavanya", "Manan", "Naina", "Ojas", "Parth", "Reva", "Samar", "Tara", "Uday", "Vihaan", "Yamini", "Zubin", "Anvi"];
const LAST = ["Sampleton", "Demowala", "Mockridge", "Testwani", "Placeholder", "Exampur"];
const BOXES = [
  { n: "Mobile App", d: "Technology", h: 0, r: 0, t: "Software Engineer" },
  { n: "Platform", d: "Technology", h: 0, r: 0, t: "Backend Engineer" },
  { n: "Quality", d: "Technology", h: 0, r: 1, t: "QA Engineer" },
  { n: "Enterprise Support", d: "Customer Success", h: 1, r: 0, t: "Support Specialist" },
  { n: "Implementation", d: "Customer Success", h: 1, r: 0, t: "Implementation Consultant" },
  { n: "Enterprise Sales", d: "Sales", h: 2, r: 1, t: "Account Manager" },
  { n: "Growth Marketing", d: "Marketing", h: 2, r: 1, t: "Marketing Associate" },
];
const DRIVERS = ["No promotion in 24 months", "Manager changed recently", "Pay below market", "High workload"];

export function sampleData(): FieldSenseData {
  // Fixed sequence, so every visit shows the same people.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  let k = 0;
  const person = () => {
    const name = `${FIRST[k % FIRST.length]} ${LAST[(k + Math.floor(k / FIRST.length)) % LAST.length]}`;
    k += 1;
    return { name, email: `${name.toLowerCase().replace(" ", ".")}@example.com` };
  };
  const me = person();
  const hr = [me, person()];
  const heads = [person(), person(), person()];
  const employees: Employee[] = [];
  const priv: PrivateRow[] = [];

  const add = (p: { name: string; email: string }, b: (typeof BOXES)[number], o: { title: string; level: string; mgr: string; owner: string; left?: number }) => {
    const id = `S${String(employees.length + 1).padStart(3, "0")}`;
    const h1 = Math.round((2 + rnd() * 3) * 10) / 10, pot = Math.round((2 + rnd() * 3) * 10) / 10, risk = Math.round(rnd() * 85);
    const joined = 60 + Math.floor(rnd() * 1800) + (o.left ?? 0);
    const rag = risk >= 65 ? "red" : risk >= 40 ? "amber" : "green";
    const planned = rnd() > 0.4;
    employees.push({
      emp_id: id, name: p.name, email: p.email, job_title: o.title, level: o.level, department: b.d, sub_vertical: b.n, joining_date: ago(joined),
      h2_rating: Math.min(5, Math.max(1, Math.round((h1 + rnd() * 1.6 - 0.8) * 10) / 10)), annual_rating: h1, h1_2026_rating: h1, potential_rating: pot,
      exit_date: o.left ? ago(o.left) : null, active: !o.left, resignation_type: o.left ? pick(["Voluntary", "Involuntary"]) : null, exit_type: null,
      previous_level: null, promoted_level: null, promotion_effective_date: joined > 500 ? ago(60 + Math.floor(rnd() * 900)) : null,
      manager_email: o.mgr, rollup_manager_email: heads[b.h].email, function_head_email: heads[b.h].email, nine_box_quadrant: "Core Player", nine_box_override: null,
      attrition_risk: risk, rag_status: rag, succession_notes: null, future_career_path: planned ? "Next role: team lead" : null, hrbp_insights: null,
      flight_risk_drivers: risk >= 40 ? [pick(DRIVERS)] : [], leadership_readiness: rnd() > 0.7 ? pick(["ready_now", "ready_1y", "ready_2y"] as const as unknown as Employee["leadership_readiness"][]) : null,
      ai_recommended_actions: planned ? ["Agree one stretch goal for this half"] : [], new_joiner_risk_score: joined < 120 ? Math.round(rnd() * 90) : null,
      location: pick(["Gurgaon", "Bangalore", "Mumbai"]), is_critical_role: rnd() > 0.82, job_status: null,
      box_name: b.n, box_owner_email: o.owner, box_hrbp_email: hr[b.r].email, hrbp_email: hr[b.r].email, sheet_synced_at: ago(0), unrated_fields: [],
    } as unknown as Employee);
    if (!o.left && rnd() > 0.75) priv.push({ emp_id: id, hrbp_rag: rag, flight_risk: null, remarks: "Sample remark: asked about growth in the last connect.", action_taken: "Sample action: career conversation booked.", action_status: "Open", last_connect: null, leaving_first_thought: null, leaving_trigger: null, leaving_could_have_changed: null });
  };

  BOXES.forEach((b, i) => {
    const owner = person();
    add(owner, b, { title: `Head of ${b.n}`, level: "L6", mgr: heads[b.h].email, owner: owner.email });
    const lead = person();
    add(lead, b, { title: `Lead ${b.t}`, level: "L4", mgr: owner.email, owner: owner.email });
    const size = 6 + (i * 3) % 7;
    for (let n = 0; n < size; n += 1) add(person(), b, { title: b.t, level: pick(["L1", "L2", "L3"]), mgr: n % 3 ? lead.email : owner.email, owner: owner.email });
    for (let n = 0; n < (i % 3); n += 1) add(person(), b, { title: b.t, level: "L2", mgr: lead.email, owner: owner.email, left: 20 + Math.floor(rnd() * 200) });
  });

  const positions = [BOXES[0], BOXES[3], BOXES[5]].map((b, i) => ({
    id: `pos${i}`, title: b.t, level: "L3", department: b.d, sub_vertical: b.n, hiring_manager_email: heads[b.h].email, status: "open", opened_on: ago(20 + i * 30),
  })) as unknown as OpenPosition[];
  const first = employees.find((e) => e.attrition_risk >= 65 && e.active) ?? employees[0];

  const data = buildFieldSenseData({
    me: { uid: "preview", email: me.email }, role: "hrbp_admin", employees, positions, priv, scopes: [],
    directory: [...hr, ...heads].map((p) => ({ email: p.email, display_name: p.name })),
    notes: [{ employee_id: first.emp_id, note: "Sample comment: spoke this week, follow up on Friday.", created_at: new Date().toISOString(), author_id: "preview" }],
    actions: [{ id: "a1", title: `Stay conversation: ${first.name}`, category: "Stay conversation", context: `Owner ${me.name} · due This week`, manager_email: null, status: "open" },
      { id: "a2", title: "Nudge: Catch-up this week", category: "Nudge", context: `From ${heads[0].name} · Could we find 20 minutes this week?`, manager_email: me.email, status: "open" }],
  });
  return fillUnconnected(data, rnd);
}

/** Pay, leave, workload, praise and box economics have no source in the live app yet. The preview invents them so every screen can be seen working. */
function fillUnconnected(d: FieldSenseData, rnd: () => number): FieldSenseData {
  const between = (a: number, b: number) => a + rnd() * (b - a);
  d.people.forEach((p) => {
    const strained = (p.risk ?? 0) >= 50;
    p.compa = Math.round(between(strained ? 0.78 : 0.88, 1.16) * 100) / 100;
    p.leave = Math.round(between(8, strained ? 290 : 190));
    p.over = rnd() < (strained ? 0.5 : 0.12) ? Math.round(between(3, 7)) : Math.floor(rnd() * 3);
    p.recog = Math.round(between(10, 260));
    if (rnd() < 0.07) p.mgrChg = Math.round(between(10, 85));
  });
  d.boxes.forEach((b, i) => {
    const hc = d.people.filter((p) => p.box === b.id).length;
    b.margin = [24, 16, 9, 27, 14, 21, 18][i % 7];
    b.rev = [46, 38, 26, 52, 33, 41, 36][i % 7];
    b.energy = [72, 58, 49, 76, 61, 68, 55][i % 7];
    b.target = hc + [1, 0, 2, 0, -1, 3, 0][i % 7];
    b.compa = Math.round((d.people.filter((p) => p.box === b.id).reduce((a, p) => a + (p.compa ?? 1), 0) / Math.max(1, hc)) * 100) / 100;
  });
  [...d.boxes].sort((a, b) => b.margin! - a.margin!).forEach((b, i) => { b.rank = i + 1; });

  // one or two Supernovas, so the 9-box and its glow can be seen
  d.people.filter((p) => p.mgr && !p.stub).slice(5, 30).filter((_, i) => i % 12 === 0).forEach((p) => { p.potN = 5; p.now = 4.8; p.rat[3] = 4.8; p.hist = p.hist.map((h) => (h.cy === "H1 2026" ? { ...h, r: 4.8 } : h)); });

  // eleven earlier months for "People at risk by month"
  const now = new Date();
  d.riskHistory = {};
  for (let m = 11; m >= 1; m -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const month: Record<string, string[]> = {};
    ["all", "flight", "burn", "grow", "perf", "wflight", "wburn", "wgrow", "wperf", "wnew"].forEach((k, i) => {
      const share = 0.06 + 0.02 * (i % 5) + (11 - m) * 0.009 + (m === 5 - (i % 3) ? 0.07 : 0);
      month[k] = d.people.filter((p) => rnd() < share * ((p.risk ?? 0) >= 40 ? 2 : 0.6)).map((p) => p.id);
    });
    d.riskHistory[`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}`] = month;
  }
  return d;
}
