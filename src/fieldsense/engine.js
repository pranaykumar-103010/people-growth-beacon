/* eslint-disable */
// FieldSense UI, ported from FieldSense_SampleUI_v11.html.
// The markup, styles and behaviour follow that file; the sample-data generators are gone and
// every record comes from the database through adapter.ts. A field with no source stays undefined
// and shows as "–" or "Not connected yet".
import { SIGCAT, COMBOS } from "./catalog";
import { HIPO_MIN, NINE_DEFAULTS, isHipoRating, placeNineBox, saveRules } from "../lib/talent-rules";

export function mountFieldSense(d0, HOOK, LOGO) {
const ME = d0.me;
let dead = false;

const DAY = 864e5;
let TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
const addD = n => new Date(TODAY.getTime() + n * DAY);
const fmtD = d => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
const fmtM = d => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
const CYCLES = ["", "", "H2", "the latest cycle"]; let CY = { now: "Annual", prev: "H2" };

/* ---------- live data: filled by load(), never by samples ---------- */
const CEO = "";
let CXOS = [], BOXES = [], EXTRA_BOXES = [], HRBPS = [], PEOPLE = [], STUBS = [], EXITS = [], HIRES = [];
const known = v => v != null && !Number.isNaN(v);
const NO_BOX = { id: "", n: "–", cxo: "", owner: "–", hrbp: "–", fn: "" };
const boxOf = id => BOXES.find(b => b.id === id) || EXTRA_BOXES.find(b => b.id === id) || NO_BOX;
/* which inputs exist in the database today; anything false shows as "not connected yet" */
let HAS = {};
function load(d) {
  CY = d.cycles; CXOS = d.cxos; BOXES = d.boxes; EXTRA_BOXES = d.extraBoxes; HRBPS = d.hrbps; PEOPLE = d.people; STUBS = d.stubs; EXITS = d.exits.map(e => Object.defineProperty({ ...e }, "hipo", { enumerable: true, get: () => isHipo(e) })); HIRES = d.hires;
  const any = k => PEOPLE.some(p => known(p[k]));
  HAS = { margin: BOXES.some(b => known(b.margin)), compa: any("compa"), leave: any("leave"), over: any("over"), recog: any("recog"), health: any("health"), incDl: any("incDl"), ijp: any("ijp"), mgrChg: any("mgrChg"),
    promo: any("promoM"), prev: any("prevRating"), ramp: any("ramp"), midci: any("midci"), goal: false, themes: false, psych: false, stuck: false, logs: false, atl: false, flagged: false, onb: false };
  HAS.load = HAS.over || HAS.leave || HAS.health; HAS.star = HAS.promo && HAS.compa && HAS.recog; HAS.hipoPay = HAS.promo || HAS.compa;
}

/* ============ HRBP Tracker: touchpoints (from v4, trust index removed) ============ */
const STAGES = [["onb", "Onboarding", "🌱"], ["perf", "Performance & growth", "📈"], ["eng", "Engagement & wellbeing", "💬"], ["rew", "Rewards & recognition", "🎖"], ["conn", "Employee connects", "🤝"], ["exit", "Exit", "🚪"]];
const TP = [
["d1w","onb","Day-1 welcome",0,"Joining day","H","Personal welcome; first-week plan shared","Welcome note","HRBP Lead"],
["bud","onb","Buddy allocation",0,"Day 1","H","Buddy named and introduced on day 1","Buddy record in Keka","HRBP Lead"],
["mc1","onb","Manager connect",0,"Day 1","H","Manager meets the joiner on day 1; role and team explained","Connect note","HRBP Lead"],
["p90","onb","90-day plan",7,"First week","H","90-day plan shared and agreed","Plan in Keka","HRBP Lead"],
["g90","onb","90-day goals",7,"First week","M","Goals for the first 90 days logged","Goals in Keka","HRBP Lead"],
["w1","onb","1-week connect",7,"Day 7","M","Settling-in check; role expectations clarified","Connect note","HRBP Lead"],
["c30","onb","30-day connect",30,"Day 30","H","Fit, early wins and blockers reviewed with manager input","Connect note + manager input","HRBP Lead"],
["c60","onb","60-day connect",60,"Day 60","M","Progress against the 90-day plan; support agreed","Connect note","HRBP Lead"],
["c90","onb","90-day connect",90,"Day 90","H","90-day plan reviewed; next goals agreed","Connect note","HRBP Lead"],
["int","onb","Intern to FTE confirmation",15,"15 days before internship ends","H","Manager confirms; HR Operations informed; offer issued","Confirmation email","HRBP Lead"],
["goal","perf","Vriddhi goal setting (H1 / H2)",30,"30 days from cycle start","H","Goals agreed and logged for every employee","Goal sheet","HRBP Lead"],
["gq","perf","Goal quality check",14,"14 days after goal setting","M","Goals are specific, measurable and linked to the box","Goal review","HRBP Lead"],
["mid","perf","Mid-cycle check-in",14,"14 days from window open","H","Two-way check-in held; risks raised early (no surprise exits)","Check-in form","HRBP Lead"],
["vrc","perf","Vriddhi review closure (H1 / H2)",15,"15 days from review window","H","Every review closed on time","Review status in Keka","HRBP Lead"],
["vrep","perf","Vriddhi report to box owner",7,"7 days after closure","M","Box report shared with the box owner","Report email","HRBP Lead"],
["cal","perf","Calibration analysis",10,"10 days after cycle closure","H","Rating distribution and shifts analysed per box","Calibration note","CHRO"],
["prm","perf","Promotion recommendation",14,"14 days after calibration","M","Cases reviewed and decided","Promotion sheet","HRBP Lead"],
["pg","perf","Performance grievance",7,"7 days","C","Heard, reviewed and closed in writing","Closure note","CHRO"],
["pip","perf","E2P initiation",5,"5 days from decision","H","Clear goals, support and review dates; HRBP present","Signed E2P plan","CHRO"],
["pipc","perf","E2P closure and outcome",90,"90 days from E2P start","H","Outcome decided: absorbed back or exit","Closure note","CHRO"],
["idp","perf","HiPo / critical growth plan",30,"30 days after talent review","M","Development plan with stretch and mentor","Growth plan","HRBP Lead"],
["ijp","perf","IJP decline conversation",14,"14 days after decision","H","Next steps discussed; manager told only with consent","Conversation note","HRBP Lead"],
["stay","eng","Stay conversation",14,"14 days after high-risk flag","H","Open conversation on growth and concerns; actions agreed","Stay note","HRBP Lead"],
["sap","eng","Survey action plan",30,"30 days after survey results","M","Team-level actions shared back with employees","Action plan","HRBP Lead"],
["life","eng","Life-event support",2,"2 days from event","H","Personal outreach; policies and leave explained","Outreach note","HRBP Lead"],
["rtl","eng","Return from personal emergency leave",7,"7 days after return","M","Re-integration plan agreed with manager","Connect note","HRBP Lead"],
["well","eng","Wellbeing check-in",3,"3 days after a health-risk flag","C","Private check-in; EAP and leave options shared","Check-in note (confidential)","CHRO"],
["lnt","eng","Leave-not-taken nudge",7,"7 days after flag","M","Manager and employee nudged; leave planned","Nudge record","HRBP Lead"],
["letter","rew","Increment / promotion letter",7,"7 days after approval","H","Letter issued and explained by the manager","Letter acknowledgement","HRBP Lead"],
["peq","rew","Pay-equity review",30,"Quarterly","M","Gaps flagged, explained or actioned","Review sheet","CHRO"],
["rec","rew","Recognition follow-through",7,"7 days from nudge","M","Recognition sent and specific","Keka praise record","HRBP Lead"],
["hcc","conn","HiPo / critical talent connect",30,"Every quarter","H","Aspirations, concerns and actions captured","Connect note","HRBP Lead"],
["mgc","conn","L5+ manager / box owner connect",30,"Monthly · minutes within 2 days","H","Minutes noted and sent to the manager after HRBP approval","Minutes email","HRBP Lead"],
["mch","conn","Manager-change handover",5,"5 days from change","H","Outgoing and incoming managers briefed; employee told","Handover note","HRBP Lead"],
["trf","conn","Transfer handover",7,"7 days from approval","M","Handover plan; new team briefed","Handover note","HRBP Lead"],
["gack","conn","Grievance acknowledgement",1,"24 hours","C","Acknowledged in writing; process and timeline shared","Acknowledgement email","CHRO"],
["gres","conn","Grievance resolution",15,"15 days","C","Investigated fairly; outcome communicated in writing","Closure note","CHRO"],
["posh","conn","POSH routing",0,"Same day","C","Routed to the Internal Committee the same day; confidentiality kept","IC routing record","CHRO + IC presiding officer"],
["res","exit","Resignation response",2,"48 hours","C","Conversation held; regretted cases escalated","Response note","CHRO"],
["exi","exit","Exit interview",14,"Before last working day","H","Candid exit conversation; themes captured","Exit form","HRBP Lead"],
["fnf","exit","Full & final settlement",45,"45 days from last day","H","Settled accurately and on time","F&F statement","HRBP Lead"],
["mei","exit","Monthly exit insights",5,"5th of each month","M","Themes shared with box owners; actions logged","Insights note","HRBP Lead"]
].map(r => ({ id: r[0], st: r[1], n: r[2], sla: r[3], slaTxt: r[4], c: r[5], std: r[6], ev: r[7], esc: r[8], conf: ["gack", "gres", "posh", "well", "pg"].includes(r[0]) }));
const CRIT = { C: "Critical", H: "High", M: "Medium" };
/* no touchpoints, gaps or unanswered questions are recorded yet */
const LOGS = [];
const DEFAULT_GAPS = [];
const BACKLOG0 = [];

/* ================= core ================= */
const STORE = "fieldsense.v11." + ME.uid, STORE_V9 = "fieldsense.v9." + ME.uid;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (a, b) => b ? Math.round(a / b * 100) : NaN;
const pctT = v => known(v) ? v + "%" : "–";
const band = v => known(v) ? Math.round(v * 100) + "%" : "–";
const ago = v => known(v) ? `${Math.round(v / 30)} months ago` : "–";
const rt = v => known(v) ? String(+(+v).toFixed(1)) : "–";
const rcls = v => "r" + Math.max(1, Math.min(5, Math.round(v)));
const avg = a0 => { const a = a0.filter(known); return a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : NaN; };
const initials = n => n.split(" ").map(x => x[0]).slice(0, 2).join("");
const first = n => n.split(" ")[0];
const emailOf = n => (P_(n) || {}).email || d0.emails[n] || "";
const teamsLink = (n, msg) => `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(emailOf(n))}&message=${encodeURIComponent(msg || `Hi ${first(n)}, `)}`;
const outlookLink = (n, subj) => `https://outlook.office.com/calendar/deeplink/compose?subject=${encodeURIComponent(subj || "Catch-up · " + n)}&to=${encodeURIComponent(emailOf(n))}`;


/* ---------- tabs & page sections (Admin can change all of this) ---------- */
const DEFAULT_TABS = [
  { id: "cxo", n: "CXO Compass", ic: "compass", roles: ["admin", "cxo"], on: true },
  { id: "mgr", n: "Manager Compass", ic: "users", roles: ["admin", "cxo", "mgr"], on: true },
  { id: "hrbp", n: "HRBP Compass", ic: "shield", roles: ["admin", "hrbp"], on: true },
  { id: "box", n: "Box Structure", ic: "grid", roles: ["admin", "cxo", "mgr", "hrbp"], on: true },
  { id: "tracker", n: "HRBP Tracker", ic: "clip", roles: ["admin", "hrbp"], on: true },
];
const DEFAULT_SECTIONS = {
  cxo: [["tabs", "Amplify · Course-correct · Act now"], ["insights", "Risk patterns & early warnings"], ["orgview", "Organisation view"]],
  mgr: [["tabs", "Amplify · Course-correct · Act now"], ["watch", "Watch-outs (risk patterns and early warnings)"], ["nudges", "This week's nudges"], ["stuck", "Work stuck waiting on others"], ["orgview", "Team view"], ["team", "My team"]],
  hrbp: [["tabs", "Amplify · Course-correct · Act now"], ["heat", "Where to spend time"], ["journey", "Employee lifecycle"], ["plan", "My action plan"], ["queue", "Intervention queue"], ["outbox", "Drafts awaiting approval"], ["auto", "Process automations"], ["connects", "Connects and minutes"], ["portfolio", "Portfolio map"]],
  box: [["kpis", "Box health · performance · margin · flight ratio"], ["map", "Box map"], ["levels", "Level-wise breakup"], ["depts", "Department-wise"], ["balance", "HiPo · LoPo balance"], ["flow", "Joiners and exits"], ["actions", "Actions needed"]],
  tracker: [["vitals", "Tracker vitals"], ["heat", "Stage heat map"], ["esc", "Escalations"], ["plan", "Collated HRBP action plan"], ["e2p", "E2P conversion"], ["flags", "Action flags"], ["gaps", "Gap action log"], ["playbook", "Signal playbook"], ["combos", "Combination playbook"]],
};
const ORG_VIEWS = [["box", "Boxes"], ["nine", "9-box"], ["crit", "Criticality"], ["bve", "Box vs. people"], ["plan", "Target plan"], ["flight", "Flight risk"]];

load(d0);

/* ---------- state ---------- */
const NINE0 = { ...NINE_DEFAULTS, perfBasis: "latest", potBasis: "keka", wKeka: 60, wLearn: 20, wInit: 20, wH1: 50, wH2: 50, labels: {} };
const CRIT0 = { min: 2, runs: true, succ: true, hard: true, perf: true, perfMin: 4 };
const S = {
  route: d0.role === "admin" ? "cxo" : d0.role, dash: d0.role === "admin" ? "cxo" : d0.role, hist: [], view: null, pid: null, ins: null, riskT: "all", watchT: "all", x: {}, msgs: [], planDue: {}, leave: {}, midC: {}, trend: {}, role: d0.role, stage: null, cxoTab: "now", orgView: "box", boxSel: "all", boxView: "overview",
  scope: "", asCxo: d0.defaults.cxo, asMgr: d0.defaults.mgr, asHrbp: d0.defaults.hrbp, trkH: "", rhythm: "weekly",
  drawer: null, modal: null, who: "mgr", tf: {}, sub: {}, more: {}, adm: "pages", admPage: "mgr", pbFilter: "P0", chat: [], animKey: "",
  cfg: { tabs: DEFAULT_TABS.map(t => ({ ...t })), sections: Object.fromEntries(Object.entries(DEFAULT_SECTIONS).map(([k, v]) => [k, v.map(([id, n]) => ({ id, n, on: true }))])), prio: {}, th: { high: 65, watch: 40, compaLow: .92, overloadBox: 30, hipo: HIPO_MIN }, nine: { ...NINE0 }, crit: { ...CRIT0 }, nudges: null, access: {} },
  prefs: { theme: "light", motion: true, countup: true, landing: "", orgView: "box", digest: "Weekly" },
  ov: {}, comments: d0.comments, actions: d0.actions, gaps: DEFAULT_GAPS.map(g => ({ ...g })), logDone: {}, flagSt: {}, backlog: BACKLOG0.map(b => ({ ...b })), audit: [], recCat: {}, work: {}, outbox: [], esc: [], logSt: {}, planSt: {}, mom: [], tcon: [], autoSt: {},
};
const PERSIST = ["cfg", "prefs", "ov", "gaps", "logDone", "flagSt", "backlog", "audit", "recCat", "work", "outbox", "esc", "logSt", "planSt", "mom", "tcon", "autoSt", "msgs", "planDue", "leave", "midC", "trend"];
/* settings saved by the previous version carry over; sections that are new in this version are slotted in at their default place */
function withNewSections(saved) {
  Object.entries(DEFAULT_SECTIONS).forEach(([page, def]) => { const l = saved[page] || (saved[page] = []);
    const old = l.findIndex(s => s.id === "heat"); if (page === "hrbp" && old > 0 && l[old + 1] && l[old + 1].id === "portfolio") { const [x] = l.splice(old, 1); x.n = "Where to spend time"; l.splice(1, 0, x); }
    def.forEach(([id, n], i) => { if (!l.some(s => s.id === id)) l.splice(Math.min(i, l.length), 0, { id, n, on: true }); }); });
  return saved;
}
try { const now = JSON.parse(localStorage.getItem(STORE) || "null"), o = now || JSON.parse(localStorage.getItem(STORE_V9) || "null");
  if (o) { const cfg = S.cfg; PERSIST.forEach(k => { if (o[k] !== undefined) S[k] = o[k]; }); S.cfg = { ...cfg, ...S.cfg, nine: { ...cfg.nine, ...(S.cfg.nine || {}) }, th: { ...cfg.th, ...(S.cfg.th || {}) }, crit: { ...cfg.crit, ...(S.cfg.crit || {}) } };
    /* a saved copy of an old default name must not hide the new one */
    const L = S.cfg.nine.labels = { ...(S.cfg.nine.labels || {}) }; if (L.HH === "Star") delete L.HH; if (L.MH === "Future star") delete L.MH; if (!now) S.cfg.sections = withNewSections(S.cfg.sections || {});
    if (S.cfg.sections.box) S.cfg.sections.box = S.cfg.sections.box.filter(s => s.id !== "bve"); /* now a tab of the Box map */
    Object.entries(DEFAULT_SECTIONS).forEach(([k, def]) => (S.cfg.sections[k] || []).forEach(s => { const d = def.find(x => x[0] === s.id); if (d) s.n = d[1]; })); } } catch (e) { }
function persist() { try { const o = {}; PERSIST.forEach(k => o[k] = S[k]); localStorage.setItem(STORE, JSON.stringify(o)); if (ME.uid !== "preview") saveRules({ hipo: S.cfg.th.hipo, nine: S.cfg.nine }); return true; } catch (e) { return false; } }
/* Done with Undo: what was closed since the page was opened, with the values it had before */
const justDone = {};
const doneKey = (id, log) => justDone[id] ? id : log && Object.keys(justDone).find(k => justDone[k].log === log.id);
/* the list as it was before those clicks, so a done item keeps its place */
function asBefore(f) { const a = S.flagSt, b = S.logDone; S.flagSt = { ...a }; S.logDone = { ...b }; Object.values(justDone).forEach(j => { S.flagSt[j.id] = j.wasFlag; if (j.log != null) S.logDone[j.log] = j.wasLog; }); try { return f(); } finally { S.flagSt = a; S.logDone = b; } }
const putBack = (o, k, v) => { if (v === undefined) delete o[k]; else o[k] = v; };
function markDone(id, log, close, note, msg) { const j = { id, log: log ? log.id : null, wasFlag: S.flagSt[id], wasLog: log ? S.logDone[log.id] : undefined };
  if (close) S.flagSt[id] = "Closed"; if (log) S.logDone[log.id] = 0;
  if (!persist()) { putBack(S.flagSt, id, j.wasFlag); if (log) putBack(S.logDone, log.id, j.wasLog); render(); toast("Not saved: this browser refused to store the change. The item is still open."); return; }
  justDone[id] = j; audit(note); render(); toast(msg); }
function undoDone(key, name) { const j = justDone[key], nowFlag = S.flagSt[j.id], nowLog = j.log != null ? S.logDone[j.log] : undefined;
  putBack(S.flagSt, j.id, j.wasFlag); if (j.log != null) putBack(S.logDone, j.log, j.wasLog);
  if (!persist()) { putBack(S.flagSt, j.id, nowFlag); if (j.log != null) putBack(S.logDone, j.log, nowLog); render(); toast("Undo was not saved: this browser refused to store the change. The item is still marked done."); return; }
  delete justDone[key]; audit("Undone, open again: " + name); render(); toast("Undone · the item is open again"); }
const doneBtns = (key, name) => `${chip("Done", "g", true)}<button class="btn ghost sm" aria-label="Undo: ${esc(name)}" ${on(() => undoDone(key, name))}>Undo</button>`;
function audit(m) { S.audit.unshift({ t: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }), who: ROLE().who, m }); S.audit = S.audit.slice(0, 80); persist(); }

/* ---------- roles & scope ---------- */
const ROLES = {
  admin: { k: "admin", label: "Admin · " + ME.name, who: ME.name, note: "Admin · sees everything" },
  cxo: { k: "cxo", label: "CXO · " + d0.defaults.cxo, who: d0.defaults.cxo, note: "CXO · own boxes" },
  mgr: { k: "mgr", label: "Manager · " + d0.defaults.mgr, who: d0.defaults.mgr, note: "Manager · own team" },
  hrbp: { k: "hrbp", label: "HRBP · " + d0.defaults.hrbp, who: d0.defaults.hrbp, note: "HRBP · assigned boxes" },
};
/* only an HRBP admin can switch views; everyone else is fixed to the role behind their sign-in */
const ROLE_OPTS = () => d0.role === "admin" ? Object.values(ROLES).filter(r => r.who) : [ROLES[d0.role]];
const ROLE = () => ROLES[S.role];
const dashRole = () => ({ cxo: "cxo", mgr: "mgr", hrbp: "hrbp", tracker: "hrbp", stage: "hrbp", box: S.role === "admin" ? "hrbp" : S.role })[S.dash] || (S.role === "admin" ? "hrbp" : S.role);
const prioKey = () => dashRole(); // priorities follow the dashboard you are on (CXO / Manager / HRBP columns of the sheet)
const P_ = n => PEOPLE.find(p => p.name === n) || STUBS.find(p => p.name === n);
const reportsOf = n => PEOPLE.filter(p => p.mgr === n);
const directsOf = n => [...PEOPLE, ...STUBS].filter(p => p.mgr === n);
const treeOf = n => { const out = [], q = [n], seen = new Set([n]); while (q.length) { const x = q.shift(); directsOf(x).forEach(p => { if (seen.has(p.name)) return; seen.add(p.name); if (!p.stub) out.push(p); q.push(p.name); }); } return out; };
const withLead = n => [P_(n), ...treeOf(n)].filter(p => p && !p.stub);
const cxoName = () => S.role === "cxo" ? ROLE().who : S.asCxo;
const mgrName = () => S.role === "mgr" ? ROLE().who : S.asMgr;
const hrbpName = () => S.role === "hrbp" ? ROLE().who : S.asHrbp;
const boxesOfHrbp = h => BOXES.filter(b => b.hrbp === h);
/* the people and boxes each page may show */
function scopeFor(route) {
  if (route === "cxo") { const c = cxoName(); let ppl = c === "All" ? PEOPLE.filter(p => !isTop(p)) : treeOf(c); if (S.scope && S.scope !== c) ppl = withLead(S.scope); const bx = BOXES.filter(b => ppl.some(p => p.box === b.id)); return { ppl, bx }; }
  if (route === "mgr") { const m = mgrName(); let ppl = treeOf(m); if (S.scope && S.scope !== m) ppl = withLead(S.scope); return { ppl, bx: BOXES.filter(b => ppl.some(p => p.box === b.id)) }; }
  if (route === "hrbp" || route === "stage" || route === "tracker") { const h = hrbpName(); let bx = boxesOfHrbp(h); if (S.scope && bx.some(b => b.id === S.scope)) bx = bx.filter(b => b.id === S.scope); return { ppl: PEOPLE.filter(p => bx.some(b => b.id === p.box) && !isTop(p)), bx }; }
  // box structure: role-limited
  let bx = S.role === "cxo" ? BOXES.filter(b => b.cxo === ROLE().who) : S.role === "mgr" ? (t => BOXES.filter(b => t.some(p => p.box === b.id)))(treeOf(ROLE().who)) : S.role === "hrbp" ? boxesOfHrbp(ROLE().who) : BOXES;
  return { ppl: (S.role === "mgr" ? treeOf(ROLE().who) : PEOPLE).filter(p => bx.some(b => b.id === p.box)), bx };
}

/* ---------- signal engine (guidelines from the prioritisation sheet) ---------- */
const prioOf = (name, role) => { const o = S.cfg.prio[name]; if (o && o[role]) return o[role]; const s = SIGCAT.find(x => x.n === name) || COMBOS.find(x => x.n === name); return s ? s[role] : "Do not use"; };
const usable = (name, role = prioKey()) => prioOf(name, role) !== "Do not use";
const HRBP_ONLY = new Set(["Off-cycle increment letter download", "Internal application declined", "Health risk- mental/ physical/ emotional- HRBP generated signal"]);
const cur = p => p.rat[3], prev = p => p.prevRating;
const perfVal = p => { const n = S.cfg.nine, a = p.rat[2], b = cur(p), both = known(a) && known(b); if (n.perfBasis === "weighted") return both ? (a * n.wH1 + b * n.wH2) / Math.max(1, n.wH1 + n.wH2) : b; return n.perfBasis === "h2" ? a : n.perfBasis === "avg2" ? (both ? (a + b) / 2 : b) : b; };
const perfBand = p => { const n = S.cfg.nine, v = perfVal(p); return v >= n.perfHi ? "H" : v >= n.perfMid ? "M" : "L"; };
const kekaPot = p => p.potN >= 3.5 ? "H" : p.potN >= 2.5 ? "M" : "L";
const potScore = p => { const n = S.cfg.nine, k = p.potN; if (n.potBasis !== "composite" || !HAS.prev || !HAS.recog) return k; const learn = cur(p) > prev(p) ? 5 : cur(p) === prev(p) ? 3 : 1, init = cur(p) >= 4 && p.recog < 90 ? 5 : p.recog < 150 ? 3 : 1; return (k * n.wKeka + learn * n.wLearn + init * n.wInit) / Math.max(1, n.wKeka + n.wLearn + n.wInit); };
const potOf = p => { const n = S.cfg.nine, v = potScore(p); return v >= n.potHi ? "H" : v >= n.potMid ? "M" : "L"; };
/* HiPo: current performance rating at or above the limit in Admin. The rule itself lives in lib/talent-rules */
const isHipo = p => isHipoRating(p.now, S.cfg.th.hipo);
/* Admin > Criticality criteria. "Hard to replace" has no field yet, so it is never counted. The mark saved on a person always wins */
const CRITC = {
  runs: ["They run a box or a team", p => BOXES.some(b => b.owner === p.name) || directsOf(p.name).length > 0, () => "runs a box or a team"],
  succ: ["They have no ready successor", p => known(p.succ) && !covered(p), () => "no ready successor", () => PEOPLE.some(p => known(p.succ))],
  hard: ["They are hard to replace, whether from outside or inside", () => false, () => "", () => false],
  perf: ["Their performance is at or above the limit", p => known(p.now) && p.now >= S.cfg.crit.perfMin, p => `rated ${rt(p.now)}`],
};
const critMet = p => Object.keys(CRITC).filter(k => S.cfg.crit[k] && (!CRITC[k][3] || CRITC[k][3]()) && CRITC[k][1](p));
const critByRule = p => !p.stub && critMet(p).length >= S.cfg.crit.min;
const critSuggest = p => !p.crit && critByRule(p);
const critWhy = p => { const m = critMet(p), l = m.map(k => CRITC[k][2](p)).join(", "), of = Object.keys(CRITC).filter(k => S.cfg.crit[k] && (!CRITC[k][3] || CRITC[k][3]())).length;
  return p.crit ? `Marked critical on the employee record. ${m.length ? `Criteria met: ${m.length} of ${of} (${l}).` : "None of the criteria in Admin is met, but the record always wins."}` : `Suggested by criteria: ${l} (${m.length} of ${of}, needs ${S.cfg.crit.min}). Not marked on the employee record.`; };
const HIPO_RULE = () => `current performance rating of ${rt(S.cfg.th.hipo)} or above`;
const isLopo = p => cur(p) < 2.5;
const FLIGHT = [
  ["Manager changed recently", p => p.mgrChg != null && p.mgrChg <= 90, p => `New manager ${p.mgrChg} days ago`],
  ["Rating trend: drop of 1+", p => prev(p) - cur(p) >= 1, p => `Rating ${rt(prev(p))} → ${rt(cur(p))}`],
  ["Off-cycle increment letter download", p => p.incDl, p => "Increment letter downloaded off-cycle"],
  ["HiPo: no promotion in 24 months or underpaid", p => isHipo(p) && (p.promoM >= 24 || p.compa < .9), p => `HiPo · ${p.promoM >= 24 ? p.promoM + " months since promotion" : ""}${p.promoM >= 24 && p.compa < .9 ? " · " : ""}${p.compa < .9 ? "paid " + Math.round(p.compa * 100) + "% of band" : ""}`],
  ["Internal application declined", p => p.ijp, p => "IJP declined recently"],
  ["Leave not taken in 6 months", p => p.leave > 180, p => `No leave in ${Math.round(p.leave / 30)} months`],
  ["After-hours overload for 3+ weeks", p => p.over >= 3, p => `After-hours load for ${p.over} weeks`],
  ["Rating stuck at 3 for 3+ cycles", p => p.rat.slice(1).every(r => r === 3), p => "Rated 3 for three cycles"],
];
const OTHER = [
  ["Not recognised in 6 months", p => p.recog > 180, p => `Not recognised in ${Math.round(p.recog / 30)} months`],
  ["Health risk- mental/ physical/ emotional- HRBP generated signal", p => p.health, p => "Wellbeing flag raised by HRBP"],
  ["New joiner behind ramp or not connected by day 60", p => p.ramp === "behind" || (p.joined > 60 && p.joined < 120 && p.connected === false), p => `Day ${p.joined}: ${p.ramp === "behind" ? "behind ramp" : ""}${p.connected === false ? " · not connected" : ""}`],
];
function signalsOf(p, role = prioKey()) {
  const all = [...FLIGHT, ...OTHER].filter(([, f]) => f(p)).map(([n, , d]) => ({ n, d: d(p), pr: prioOf(n, role) }));
  return all.filter(s => s.pr !== "Do not use" && (!HRBP_ONLY.has(s.n) || role === "hrbp"));
}
const riskOf = p => p.risk, isAtRisk = p => ["High", "Medium"].includes(flight(p));
const isTop = p => ["L7", "L10"].includes(p.level) && CXOS.some(c => c.n === p.name);
function flight(p) { const o = S.ov[p.id]; if (o && o.fr) return o.fr; if (p.fr) return p.fr; const c = riskOf(p); if (!known(c)) return "Not set"; return c >= S.cfg.th.high ? "High" : c >= S.cfg.th.watch ? "Medium" : "Low"; }
const toneOfFlight = f => f === "High" ? "r" : f === "Medium" ? "a" : f === "Low" ? "g" : "";
function ragOf(p) {
  const o = S.ov[p.id]; if (o && o.rag) return o.rag; if (p.ragDb && !(o && o.fr)) return p.ragDb;
  if (flight(p) === "High" || isLopo(p) || p.health || workOf(p) === "On E2P") return "r";
  if (flight(p) === "Medium" || p.over >= 3 || p.leave > 180) return "a"; return flight(p) === "Low" ? "g" : "n";
}
const workOf = p => S.work[p.id] || p.work;
const RAGN = { r: "Red", a: "Amber", g: "Green", n: "Not set" };
const SEGN = { HH: "Supernova", HM: "High performer", HL: "Solid expert", MH: "Star", MM: "Core player", ML: "Effective", LH: "Enigma", LM: "Inconsistent", LL: "Talent risk" };
const segKey = p => p.stub ? "NA" : placeNineBox({ byHand: p.segSet, stored: p.seg, perf: perfVal(p), pot: potScore(p) }, S.cfg.nine) || "NA";
const novaPotT = () => S.cfg.nine.novaPot >= 5 ? "potential 5" : `potential ${rt(S.cfg.nine.novaPot)} or above`;
/* the High potential row has its own rules, so its two renamed boxes say them */
const segRule = k => k === "HH" ? `Performance ${rt(S.cfg.nine.nova)} or above and ${novaPotT()}` : k === "MH" ? `High potential, performance ${rt(S.cfg.nine.perfMid)} or above, not a Supernova` : "";
const segName = k => (S.cfg.nine.labels && S.cfg.nine.labels[k]) || SEGN[k] || "Not placed yet";
const combosOf = p => {
  const out = [];
  if (isHipo(p) && p.promoM >= 24 && p.compa < .9 && p.recog > 180) out.push("HiPo + no promotion 24 months + underpaid + not recognised");
  if (p.incDl && (p.rat.slice(1).every(r => r === p.rat[3]) || p.promoM >= 24)) out.push("Increment letter download + rating plateau or no promotion");
  if (p.ijp && cur(p) >= 3 && p.promoM >= 24 && isHipo(p)) out.push("IJP declined + rated 3+ + no promotion in 24 months- Hipo");
  if (p.over >= 3 && p.leave > 180) out.push("After-hours 3+ weeks + leave not taken + work overload");
  if (p.ramp === "behind" && p.connected === false) out.push("Joiner behind ramp + not connected by day 60 + manager change in first 90 days");
  if (p.rat.slice(1).every(r => r === 3) && p.tenure >= 2 && p.tenure <= 4) out.push("Rating stuck at 3 + tenure 2–4 years + no learning or initiatives");
  return out.map(n => COMBOS.find(c => c.n.startsWith(n.slice(0, 25)))).filter(Boolean);
};
const COMBO_SHORT = c => c.means.split(":")[0];

/* ---------- box metrics ---------- */
const membersOf = id => PEOPLE.filter(p => p.box === id && !isTop(p));
function boxRag(b) { const o = S.ov["box:" + b.id]; if (o) return o; if (!known(b.margin) || !known(b.rev)) return "n"; return b.margin < 12 || b.rev < 30 ? "r" : b.margin < 20 ? "a" : "g"; }
function boxStats(b) {
  const m = membersOf(b.id), ex = EXITS.filter(e => e.box === b.id);
  return { m, hc: m.length, perf: avg(m.map(cur)), hipo: m.filter(isHipo), lopo: m.filter(isLopo), high: m.filter(p => flight(p) === "High"), watch: m.filter(p => flight(p) === "Medium"), over: m.filter(p => p.over >= 3), exits: ex, early: ex.filter(e => e.tenM < 12), rag: boxRag(b) };
}

/* ---------- icons ---------- */
const IP = {
  exit: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9", plus: "M12 5v14M5 12h14",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z", users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z", clip: "M9 4h6v2H9zM7 5H5v16h14V5h-2M9 11h6M9 15h4",
  set: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  adm: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6", spark: "M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z", x: "M18 6 6 18M6 6l12 12",
  star: "M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z", cal: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", chk: "M20 6 9 17l-5-5",
  chat: "M4 5h16v11H9l-5 4z", flag: "M5 21V4M5 4h11l-2 4 2 4H5", arrow: "M5 12h14M12 5l7 7-7 7", up: "M6 15l6-6 6 6", dn: "M6 9l6 6 6-6", search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0", lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4", info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z", bolt: "M13 2 4 14h7l-1 8 9-12h-7z", trend: "M3 17l6-6 4 4 8-8M14 7h7v7",
};
const ic = (k, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IP[k] || IP.info}"/></svg>`;

/* ---------- handler & tip registries ---------- */
let H = [], T = [];
const on = fn => { H.push(fn); return `data-h="${H.length - 1}"`; };
const clk = fn => `${on(fn)} tabindex="0" role="button"`;
const tip = (t, i, s, a) => { T.push({ t, i, s: okT(s), a: okT(a) }); return `data-t="${T.length - 1}"`; };

/* ---------- atoms ---------- */
const chip = (t, tone = "", dot = false) => `<span class="chip ${tone}">${dot ? "<i></i>" : ""}${esc(t)}</span>`;
const prChip = pr => chip(pr, pr === "P0" ? "r" : pr === "P1" ? "a" : pr === "P2" ? "b" : "");
const ragChip = r => chip(RAGN[r], r === "n" ? "" : r, true);
const av = (n, cls = "") => { const p = P_(n), sn = p && supernova(p); return `<span class="av ${cls}${sn ? " nova" : ""}"${sn ? ` title="${esc(segName("HH"))}"` : ""}>${initials(n)}</span>`; };
const pname = p => `<div class="pn">${av(p.name)}<div><b>${esc(p.name)}</b><span>${esc(p.level)} · ${esc(p.title)}${p.title.includes(boxOf(p.box).n) ? "" : " · " + esc(boxOf(p.box).n)}</span></div></div>`;
const num = (v, cls = "") => `<span class="num ${cls}" data-n="${esc(v)}">${esc(v)}</span>`;
const spark = r => { const w = 60, h = 20, x = i => 4 + i * (w - 8) / (r.length - 1), y = v => h - 3 - (v - 1) / 4 * (h - 6); return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${r.map((v, i) => x(i) + "," + y(v)).join(" ")}"/>${r.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2" fill="currentColor"/>`).join("")}</svg>`; };
const card = (title, sub, body, o = {}) => `<section class="card ${o.cls || ""}" ${o.id ? `id="${o.id}"` : ""}>${title ? `<div class="ch"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}</div>${o.right || ""}</div>` : ""}${body}</section>`;
const seg = (opts, val, set, cls = "") => `<div class="seg ${cls}" role="group">${opts.map(([k, l]) => `<button class="${val === k ? "on" : ""}" aria-pressed="${val === k}" ${on(() => { set(k); render(); })}>${l}</button>`).join("")}</div>`;
const sel = (val, opts, set, label) => `<select class="sel" aria-label="${label}" data-c="${on(e => { set(e.target.value); render(); }).match(/\d+/)[0]}">${opts.map(o => Array.isArray(o) ? `<option value="${esc(o[0])}" ${o[0] === val ? "selected" : ""}>${esc(o[1])}</option>` : `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
const swt = (val, set, label) => `<span class="toggle" ${clk(() => { set(!val); persist(); render(); })} aria-pressed="${val}"><span class="sw ${val ? "on" : ""}"></span>${label}</span>`;
let toastT; function toast(m) { const el = document.getElementById("toast"); el.textContent = m; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2600); }
const visible = (page, id) => { const l = S.cfg.sections[page]; const x = l && l.find(s => s.id === id); return !x || x.on; };
const ordered = page => (S.cfg.sections[page] || []).filter(s => s.on).map(s => s.id);

/* ---------- Vriddhi lamb (original mascot; swap for your own asset) ---------- */
function diya(mode = "dig", size = 120) {
  const wool = [[34,40,13],[48,34,14],[62,38,13],[72,48,11],[26,52,11],[40,56,13],[56,56,13],[68,58,10]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  const body = `<g class="l-body"><g class="l-legs" fill="#5B5170"><rect x="34" y="64" width="5" height="12" rx="2.5"/><rect x="58" y="64" width="5" height="12" rx="2.5"/></g>
    <g fill="#FFFFFF" stroke="#E4DDF2" stroke-width="1.2">${wool}</g>
    <g class="l-head"><ellipse cx="22" cy="42" rx="11" ry="12.5" fill="#F7E9E4"/><ellipse cx="12" cy="36" rx="6" ry="3.2" fill="#F2C9D6" transform="rotate(-25 12 36)"/><ellipse cx="31" cy="33" rx="6" ry="3.2" fill="#F2C9D6" transform="rotate(25 31 33)"/>
    <g fill="#FFFFFF" stroke="#E4DDF2" stroke-width="1"><circle cx="17" cy="31" r="5"/><circle cx="23" cy="29" r="5.5"/><circle cx="28" cy="32" r="4.5"/></g>
    <g class="l-eyes"><circle cx="18" cy="42" r="2" fill="#3B3355"/><circle cx="26" cy="42" r="2" fill="#3B3355"/></g><circle cx="14.5" cy="47" r="2.2" fill="#F7B6C8" opacity=".8"/><circle cx="29.5" cy="47" r="2.2" fill="#F7B6C8" opacity=".8"/>
    <path d="M19.5 49q2.5 2 5 0" stroke="#3B3355" stroke-width="1.5" fill="none" stroke-linecap="round"/></g></g>`;
  if (mode === "dig") return `<svg class="diya lamb dig" width="${size}" height="${size * .8}" viewBox="0 0 120 96" aria-label="Vriddhi the lamb digging deeper">${body}
    <g class="d-shovel"><line x1="78" y1="46" x2="98" y2="74" stroke="#9C7B5B" stroke-width="3" stroke-linecap="round"/><path d="M94 70l10 4-4 10-10-4z" fill="#B9C3D6"/></g>
    <path d="M70 88q20-10 46 0z" fill="#D9C2A5"/>${[0, 1, 2, 3, 4].map(i => `<circle class="d-dirt" style="animation-delay:${i * .18}s" cx="${98 + i}" cy="84" r="${2 + i % 2}" fill="#C4A27E"/>`).join("")}</svg>`;
  return `<svg class="diya lamb type" width="${size}" height="${size * .8}" viewBox="0 0 120 96" aria-label="Vriddhi the lamb tapping a laptop">${body}
    <rect x="76" y="46" width="36" height="24" rx="3" fill="#E9EEFB" stroke="#9DB7EC"/><rect x="80" y="50" width="28" height="16" rx="2" fill="#BFD3FA" class="d-screen"/>
    <path d="M72 72h44l-4 6H76z" fill="#C9D3EA"/><g class="d-arm"><line x1="72" y1="54" x2="84" y2="72" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/><line x1="72" y1="54" x2="84" y2="72" stroke="#E4DDF2" stroke-width="1" stroke-linecap="round"/></g>
    <g class="d-bubble"><circle cx="106" cy="38" r="8" fill="#F5A9C8"/><text x="106" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">!</text></g></svg>`;
}

/* ---------- drill & overlays: every drill is a page with a Back button ---------- */
function pushHist() { S.hist.push({ route: S.route, view: S.view, pid: S.pid, ins: S.ins, stage: S.stage, scope: S.scope, boxSel: S.boxSel, y: window.scrollY }); if (S.hist.length > 30) S.hist.shift(); }
function goBack() { const h = S.hist.pop(); if (!h) { const sc = S.scope; go(S.dash); if (sc) { S.scope = sc; render(); } return; } Object.assign(S, { route: h.route, view: h.view, pid: h.pid, ins: h.ins, stage: h.stage, scope: h.scope, boxSel: h.boxSel, drawer: null, modal: null }); render(); setTimeout(() => window.scrollTo(0, h.y || 0), 0); }
function goDetail(route, o) { pushHist(); Object.assign(S, { route, drawer: null, modal: null }, o); render(); window.scrollTo(0, 0); }
const drill = (title, sub, people, extra = {}) => goDetail("list", { view: { title, sub, people, ...extra } });
const drillBoxes = (title, sub, boxes) => goDetail("list", { view: { title, sub, boxes } });
const drillExits = (title, sub, exits) => goDetail("list", { view: { title, sub, exits } });
const profile = p => p && goDetail("person", { pid: p.id });
const openInsight = ins => goDetail("insight", { ins, view: { stage: 0 } });
const openStage = id => goDetail("stage", { stage: id, view: null });
const openTab = k => goDetail("tab", { view: { tab: k } });
const openBox = b => { S.modal = { type: "box", id: b.id, level: 1 }; render(); };
const actionThis = (target, kinds, people) => { S.modal = { type: "assign", target, people: people || [], pick: (people || []).map(p => p.id), kinds: kinds || ["Stay conversation", "Growth or pay case", "Workload rebalance", "Coach the manager", "Name a successor", "Recognise", "Other"], step: 1 }; render(); };
const askReason = (what, apply) => { S.modal = { type: "reason", what, apply }; render(); };

/* ================= Insights: Working well · Slipping · Needs you now ================= */
const TABS3 = [["right", "Amplify", "What is working: recognise it and build on it"], ["wrong", "Course-correct", "Trends slipping this cycle: fix them before they turn urgent"], ["now", "Act now", "Risks with an immediate cost: decide or delegate this week"]];
const BLOCKED = {};   // PRs / tasks waiting: not connected yet
const PSYCH = {};     // survey favourable %: not connected yet
const EXIT_MGR = id => EXITS.filter(e => e.box === id && e.theme === "Manager").length;
const topBy = (arr, f) => [...arr].sort((a, b) => f(b) - f(a))[0];
const fnOf = list => { const c = {}; list.forEach(p => c[boxOf(p.box).n] = (c[boxOf(p.box).n] || 0) + 1); const e = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return e ? e : ["—", 0]; };
const topDriver = list => { const c = {}; list.forEach(p => p.drivers.forEach(d => c[d] = (c[d] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
const topSignal = list => { const td = topDriver(list)[0]; if (td) return td[0].toLowerCase(); const c = {}; list.forEach(p => FLIGHT.forEach(([n, f]) => { if (f(p) && usable(n)) c[n] = (c[n] || 0) + 1; })); const e = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return e ? e[0].toLowerCase() : "no single signal"; };

function I(o) { return { tone: "b", unit: "", acts: null, ...o }; }
const critOf = ppl => ppl.filter(p => p.crit);
const covered = p => p.succ === "now" || p.succ === "1y";


/* ================= Lifecycle stages (HRBP) ================= */
function tdue(l) { return l.trig + TP.find(t => t.id === l.tp).sla; }
function tstat(l) { const d = S.logDone[l.id] != null ? S.logDone[l.id] : l.done; const du = tdue(l); if (d != null) return d <= du ? "ontime" : "late"; return du < 0 ? "overdue" : "open"; }

/* ================= Shared visuals ================= */

/* --- organisation view: boxes · 9-box · criticality · target plan · flight risk --- */
function dots(list, cap = 12) {
  list = [...list.filter(supernova), ...list.filter(p => !supernova(p))]; /* a Supernova is never hidden behind "+3" */
  return `<span class="cchips">${list.slice(0, cap).map((p, i) => pdot(p, i)).join("")}${list.length > cap ? `<span class="pdot more">+${list.length - cap}</span>` : ""}</span>`;
}
const PLEG = `<div class="legend"><span><i class="ring" style="border-color:#FF6B6B"></i>High flight risk</span><span><i class="ring" style="border-color:#F5A623"></i>Watch</span><span><i class="ring" style="border-color:transparent;background:rgba(255,255,255,.14)"></i>Low</span><span class="faint">Click a person for their profile</span></div>`;

/* --- lifecycle journey (HRBP) --- */

/* --- box-owner heat map (HRBP) --- */
function ownerHeat(bx) {
  const rows = bx.map(b => { const m = membersOf(b.id), names = new Set(m.map(p => p.name));
    const f = m.filter(p => flight(p) === "High").length + .5 * m.filter(p => flight(p) === "Medium").length, w = m.filter(p => p.over >= 3 || p.leave > 180).length, pf = m.filter(p => isLopo(p) || prev(p) - cur(p) >= 1).length;
    const sla = LOGS.filter(l => names.has(l.emp) && tstat(l) === "overdue").length, wb = m.filter(p => p.health).length + (PSYCH[b.id] < 55 ? 1 : 0);
    const hrs = Math.min(8, Math.round(f * .8 + w * .4 + pf * .5 + sla * .6 + wb * 1 + 1));
    return { b, m, cells: [["Flight risk", f, m.filter(p => isAtRisk(p))], ["Workload", HAS.load ? w : null, m.filter(p => p.over >= 3 || p.leave > 180)], ["Performance", pf, m.filter(p => isLopo(p) || prev(p) - cur(p) >= 1)], ["Lifecycle SLAs", HAS.logs ? sla : null, []], ["Wellbeing", HAS.health || HAS.psych ? wb : null, m.filter(p => p.health)]], hrs };
  }).sort((a, b) => b.hrs - a.hrs);
  const tone = v => v == null ? "n" : v >= 3 ? "r" : v >= 1.5 ? "a" : v > 0 ? "b" : "g";
  return `<div style="overflow-x:auto"><table class="heatt"><thead><tr><th>Box owner</th>${rows[0] ? rows[0].cells.map(c => `<th>${c[0]}</th>`).join("") : ""}<th>Your hours / week</th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="lk" ${on(() => profile(P_(r.b.owner)))}>${esc(r.b.owner)}</button><div class="xs faint">${esc(r.b.n)}</div></td>${r.cells.map(([n, v, list]) => `<td><span class="hc ${tone(v)}" ${clk(() => drill(`${r.b.n} · ${n}`, "Box-owner heat map", list))} ${v == null ? tip(`${r.b.owner} · ${n}`, "Not connected yet", "", "") : heatTip(r.b, n, v, list)}>${v == null ? "–" : v || "·"}</span></td>`).join("")}<td><span class="hrs"><i style="width:${r.hrs / 8 * 100}%"></i></span><b>${r.hrs}h</b></td></tr>`).join("")}</tbody></table></div>`;
}

/* --- intervention queue (HRBP) --- */
function queueItems(ppl, bx, h) {
  const Q = [], names = new Set(ppl.map(p => p.name));
  LOGS.filter(l => l.hrbp === h && (names.has(l.emp) || l.conf) && tstat(l) === "overdue").forEach(l => { const t = TP.find(x => x.id === l.tp); Q.push({ id: "L" + l.id, k: t.c === "C" ? "Escalation" : "Key moment", w: t.c === "C" ? 100 : 55, t: `${t.n} · ${l.conf ? "Confidential case" : l.emp}`, why: `${-tdue(l)} days past SLA (${t.slaTxt})`, log: l, p: P_(l.emp) }); });
  ppl.forEach(p => combosOf(p).forEach(c => { if (prioOf(c.n, "hrbp") === "Do not use") return; Q.push({ id: "C" + p.id + c.n.slice(0, 6), k: "Impact", w: prioOf(c.n, "hrbp") === "P0" ? 90 : 70, t: `${COMBO_SHORT(c)}: ${p.name}`, why: c.do, p }); }));
  ppl.filter(p => flight(p) === "High").forEach(p => Q.push({ id: "F" + p.id, k: "Impact", w: 80 + (p.risk || 0) / 100, t: `Stay conversation: ${p.name}`, why: `High flight risk${known(p.risk) && !p.fr ? ` · score ${p.risk}/100` : ""}${p.drivers.length ? " · " + p.drivers.join(", ") : ""}`, p }));
  ppl.filter(p => p.incDl).forEach(p => Q.push({ id: "Q" + p.id, k: "Impact", w: 88, t: `Quiet exit: ${p.name}`, why: "Increment letter downloaded off-cycle · stay conversation; never mention the download", p }));
  ppl.filter(p => p.health).forEach(p => Q.push({ id: "W" + p.id, k: "Escalation", w: 95, t: `Wellbeing check: ${p.name}`, why: "HRBP-raised flag · private check-in within 3 days", p }));
  bx.filter(b => EXIT_MGR(b.id) >= 2).forEach(b => Q.push({ id: "M" + b.id, k: "Manager coaching", w: 75, t: `Manager hotspot: ${b.owner} (${b.n})`, why: "Exits cite the manager · attrition above company average", p: P_(b.owner) }));
  LOGS.filter(l => l.hrbp === h && names.has(l.emp) && tstat(l) === "open" && tdue(l) <= 3).forEach(l => { const t = TP.find(x => x.id === l.tp); Q.push({ id: "N" + l.id, k: "Key moment", w: 45, t: `${t.n} · ${l.emp}`, why: tdue(l) <= 0 ? "Due today" : `Due in ${tdue(l)} days`, log: l, p: P_(l.emp) }); });
  const seen = new Set(); return Q.filter(q => (S.flagSt[q.id] || "Open") !== "Closed").sort((a, b) => b.w - a.w).filter(q => { const k = q.p ? q.p.id + q.k + q.t.split(":")[0] : q.t; const k2 = q.p ? q.p.id + q.t.split(":")[0] : q.t; if (seen.has(k2)) return false; seen.add(k2); return true; });
}
const KTONE = { "Escalation": "r", "Impact": "v", "Manager coaching": "a", "Key moment": "b" };
function queueList(Q, max = 8) {
  return Q.length ? `<div class="qwrap">${Q.slice(0, max).map((q, i) => { const dk = doneKey(q.id, q.log); return `<div class="act ${dk ? "isdone" : ""}"><span class="rnk">${i + 1}</span><div class="tx"><div>${chip(q.k, KTONE[q.k])} <b ${q.p ? clk(() => profile(q.p)) : ""} style="${q.p ? "cursor:pointer" : ""}">${esc(q.t)}</b></div><span>${esc(q.why)}</span>${msgChip(q.id)}</div><div class="bt">${dk ? doneBtns(dk, q.t) : `${q.p && q.k !== "Escalation" ? `<a class="btn ghost sm" href="${outlookLink(q.p.name, "Conversation · " + q.p.name)}" target="_blank" rel="noopener">${ic("cal", 13)}Book</a>` : ""}${msgBtn(() => queueMsg(q))}<button class="btn sm" ${on(() => markDone(q.id, q.log, true, "Closed queue item: " + q.t, "Done · recorded in the audit log"))}>Done</button>`}</div></div>`; }).join("")}</div>${Q.length > 3 ? `<button class="link" ${on(() => { S.x.qAll = !S.x.qAll; render(); })}>${S.x.qAll ? "Show fewer" : `Show all ${Q.length}`}</button>` : ""}` : `<div class="allclear">${ic("chk", 16)} All clear</div>`;
}

/* ================= inputs that have no source yet stay empty ================= */
const lvlN = l => +String(l).replace("L", "");
const RATE_N = { 5: "Outstanding", 4: "Exceeds expectations", 3: "Meets expectations", 2: "Partially meets", 1: "Below expectations" };
const rateN = v => known(v) ? RATE_N[Math.max(1, Math.min(5, Math.round(v)))] : "Not rated";
const READY = { now: "Ready now", "1y": "Ready in 1 year", "2y": "Ready in 2 years", ic: "Individual contributor" };
const STUCK = [], ATL = [], INTERNS = [], CONNECTS = [], TALENTCON = [], CALIB = [], GRIEV = [], E2P_HIST = [], ONB_SENIOR = [];
const ISTEP = ["Confirmation email sent to manager", "Manager confirmed", "Shared with HR Operations", "Offer letter issued"];
/* standard auto-nudges (editable in Admin) */
const NUDGE_RULES0 = [
  ["stuck", "Work stuck waiting on others", "Task or PR waiting more than 3 days", "Manager (copy: person waiting and the person it waits on)", "Daily until cleared"],
  ["leave", "Leave not taken", "No leave in 6 months", "Manager and employee", "Once, then every 30 days"],
  ["recog", "Good work not recognised", "Rated 3+ and not recognised in 6 months", "Manager", "Monthly"],
  ["over", "After-hours overload", "After-hours work 3+ weeks in a row", "Manager (copy: HRBP)", "Weekly"],
  ["nj", "New joiner not connected", "Not connected or behind ramp by day 60", "Manager and buddy (copy: HRBP)", "Once"],
  ["midci", "Mid-cycle check-in pending", "Not done 7 days after the window opens", "Manager", "Every 3 days"],
  ["goal", "Vriddhi goals not set", "No goals 30 days after cycle start", "Manager and employee", "Weekly"],
  ["rev", "Vriddhi review not closed", "3 days before the closure deadline", "Manager", "Daily"],
  ["fr", "Critical / HiPo at high flight risk", "Flight risk turns High", "Box owner and HRBP", "Once, same day"],
  ["intern", "Internship ending", "15 days before the internship ends", "Manager for confirmation, then HR Operations", "Once per step"],
].map(([id, n, c, to, f]) => ({ id, n, c, to, f, on: true }));
const nudgeRules = () => S.cfg.nudges || NUDGE_RULES0;

/* ================= Pages ================= */
const hdr = (eb, h, sub, right = "") => `<header class="hd"><div><div class="eb">${eb}</div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="hd-r">${right}</div></header>`;
function headline(R) { const now = R.now.filter(x => x.tone === "r"), wr = R.wrong.filter(x => x.tone === "r"); const a = now[0] || wr[0] || R.now.find(x => x.tone === "a"); const g = R.right.find(x => x.tone === "g" && !x.nd);
  return `${a ? `${esc(a.title)}: <b>${esc(a.val)}</b>` : "Nothing urgent"}${g ? ` · ${esc(g.title.toLowerCase().replace(/\bhipo/g, "HiPo"))}: <b>${esc(g.val)}</b>` : ""}.`; }

/* ---------- CXO Compass (no scroll) ---------- */

/* ---------- Manager Compass ---------- */
function nudgesFor(team) {
  const N = [], add = (p, k, t, s, href, lbl) => { const id = "nd" + p.id + k; if ((S.flagSt[id] || "Open") === "Open") N.push({ id, p, t, s, href, lbl, k }); };
  team.filter(p => p.over >= 3).slice(0, 2).forEach(p => add(p, "load", `Rebalance ${first(p.name)}'s load`, `After-hours for ${p.over} weeks`, outlookLink(p.name, "Workload check-in · " + p.name), "Book in Outlook"));
  team.filter(p => isHipo(p) && isAtRisk(p)).slice(0, 2).forEach(p => add(p, "grow", `Growth conversation with ${first(p.name)}`, `HiPo on ${flight(p)} flight risk`, outlookLink(p.name, "Growth conversation · " + p.name), "Book in Outlook"));
  team.filter(p => p.leave > 180).slice(0, 1).forEach(p => add(p, "leave", `Nudge ${first(p.name)} to plan a break`, `No leave in ${Math.round(p.leave / 30)} months`, teamsLink(p.name, `Hi ${first(p.name)}, you haven't had a break in a while. Shall we plan some time off?`), "Message in Teams"));
  team.filter(p => p.recog > 180 && !isLopo(p)).slice(0, 1).forEach(p => add(p, "rec", `Recognise ${first(p.name)}`, `Not recognised in ${Math.round(p.recog / 30)} months`, teamsLink(p.name, `Hi ${first(p.name)}, thank you for `), "Recognise in Teams"));
  team.filter(p => prev(p) - cur(p) >= 1).slice(0, 1).forEach(p => add(p, "drop", `Talk to ${first(p.name)} about the rating drop`, `${prev(p)} → ${cur(p)} in ${CYCLES[3]}`, outlookLink(p.name, "Check-in · " + p.name), "Book in Outlook"));
  team.filter(p => p.ramp === "behind").slice(0, 1).forEach(p => add(p, "nj", `Check in with ${first(p.name)} (new joiner)`, `Day ${p.joined}, behind ramp`, outlookLink(p.name, "New joiner check-in"), "Book in Outlook"));
  return N.slice(0, 5);
}
function setFlight(p) { S.modal = { type: "flight", id: p.id }; render(); }
function nudgeCard(N) {
  return card("This week's nudges", "At most five · each one click", `<div class="nudge-hero">${diya("type", 58)}<p class="sm">${N.length ? `<b>${N.length} things</b> would help your team this week.` : "Nothing this week. Your team is in good shape."}</p></div><div>${N.slice(0, S.x.nAll ? 9 : 3).map(n => `<div class="act"><span class="ico ${n.k === "load" || n.k === "drop" ? "a" : n.k === "rec" ? "g" : "b"}">${ic(n.k === "rec" ? "star" : n.k === "leave" ? "cal" : "bolt", 14)}</span><div class="tx"><b>${esc(n.t)}</b><span>${esc(n.s)}</span></div><div class="bt"><a class="btn sm" href="${n.href}" target="_blank" rel="noopener" ${on(() => { S.flagSt[n.id] = "Done"; persist(); })}>${n.lbl}</a><button class="btn ghost sm" ${on(() => { S.flagSt[n.id] = "Later"; persist(); render(); toast("Snoozed for a week"); })}>Later</button></div></div>`).join("")}</div>${N.length > 3 ? `<button class="link" ${on(() => { S.x.nAll = !S.x.nAll; render(); })}>${S.x.nAll ? "Show fewer" : `Show all ${N.length}`}</button>` : ""}`);
}

/* ---------- HRBP Compass ---------- */

/* ---------- HRBP stage page ---------- */

/* ---------- Box Structure ---------- */
function pageBox() {
  const sc = scopeFor("box"); let bx = sc.bx; if (S.boxSel !== "all" && bx.some(b => b.id === S.boxSel)) bx = bx.filter(b => b.id === S.boxSel); else S.boxSel = "all";
  const ppl = PEOPLE.filter(p => bx.some(b => b.id === p.box) && !isTop(p)), one = bx.length === 1 ? bx[0] : null;
  const st = bx.map(boxStats), ragC = { r: st.filter(s => s.rag === "r").length, a: st.filter(s => s.rag === "a").length, g: st.filter(s => s.rag === "g").length, n: st.filter(s => s.rag === "n").length };
  const hiR = ppl.filter(p => flight(p) === "High").length, mg = one ? one.margin : HAS.margin ? Math.round(bx.reduce((a, b) => a + (b.margin || 0) * boxStats(b).hc, 0) / Math.max(1, ppl.length)) : NaN;
  const chooser = `<div class="boxchips"><button class="fchip ${S.boxSel === "all" ? "on" : ""}" ${on(() => { S.boxSel = "all"; S.x = {}; render(); })}>All boxes · ${sc.bx.length}</button>${sc.bx.map(b => `<button class="fchip ${S.boxSel === b.id ? "on" : ""}" ${on(() => { S.boxSel = b.id; S.x = {}; render(); })}><i class="rd r-${boxRag(b)}"></i>${esc(b.n)}</button>`).join("")}</div>`;
  const head = hdr(HAS.margin ? "Box Structure · from Bridge" : "Box Structure", one ? `${esc(one.n)} ${ragChip(boxRag(one))} <span class="xs faint">${known(one.rank) ? `rank #${one.rank} · ` : ""}box owner ${esc(one.owner)}</span>` : `${sc.bx.length} boxes · ${ppl.length} people`, "", seg([["overview", "Overview"], ["heads", "Box owner tags"]], S.boxView, v => S.boxView = v) + (S.hist.length ? backBtn() : ""));
  if (S.boxView === "heads") return head + chooser + boxHeads(bx);
  const sec = {
    kpis: () => `<div class="grid g4">
      ${kpi("Box performance", one ? PERFW[boxRag(one)] : ragC.n === st.length ? "–" : `${ragC.g} green`, one ? (boxRag(one) === "n" ? "Needs margin and revenue" : "Box status") : ragC.n === st.length ? "Needs margin and revenue per box" : `${ragC.a} amber · ${ragC.r} red`, one ? boxRag(one) : ragC.n === st.length ? "" : ragC.r ? "r" : "g", () => drill("Boxes", "Box health", ppl))}
      ${kpi("Employee performance", rt(avg(ppl.map(cur))) + " / 5", `${ppl.filter(isHipo).length} HiPos · ${ppl.filter(isLopo).length} low performers`, avg(ppl.map(cur)) >= 3.4 ? "g" : "a", () => drill("Everyone", "Performance", ppl))}
      ${kpi("Margin", pctT(mg), !known(mg) ? "Not connected yet" : one ? `₹${one.rev} L revenue per head` : "Weighted by headcount", !known(mg) ? "" : mg >= 20 ? "g" : mg >= 12 ? "a" : "r", () => { })}
      ${kpi("Flight ratio", pctT(pct(hiR, ppl.length)), `${hiR} high · ${ppl.filter(p => flight(p) === "Medium").length} watch`, pct(hiR, ppl.length) > 12 ? "r" : pct(hiR, ppl.length) > 6 ? "a" : "g", () => drill("High flight risk", "Flight ratio", ppl.filter(p => flight(p) === "High")))}</div>` + (one ? boxPanel(one) : ""),
    map: () => { const ov = orgView(ppl, sc.bx.filter(b => S.boxSel === "all" || b.id === S.boxSel), ["box", "nine", "crit", "bve"], { bve: () => `<p class="xs faint" style="margin:0 0 10px">${one ? `Highlighted row: ${esc(one.n)} · click a cell for the people` : "How box performance and employee performance line up · click a cell for the people"}</p>${boxVsEmp(sc.bx, one)}` }); return card("Box map", "Toggle between the boxes, 9-box, criticality and box vs. people · click a box for its insights", ov.body, { right: ov.right }); },
    levels: () => card("Level-wise breakup", "Coloured by performance · click a segment", levelBars(ppl)),
    depts: () => card(one ? "Role mix in the box" : "Department-wise", "Click a bar for the people", deptBars(ppl, !!one)),
    balance: () => card("HiPo · LoPo balance", "Which way is the box tipping? Click a side for the people", balance(ppl)),
    flow: () => card("Joiners and exits", "Last 12 months · up = joined, down = left", flow(ppl, bx)),
    actions: () => card("Actions needed", "Suggested from this box's signals", boxActions(bx, ppl), { cls: "act-box" }),
  };
  const order = ordered("box"), out = []; let i = 0;
  while (i < order.length) { const k = order[i], n = order[i + 1]; if (["levels", "depts", "balance", "flow"].includes(k) && ["levels", "depts", "balance", "flow"].includes(n)) { out.push(`<div class="grid g2">${sec[k]()}${sec[n]()}</div>`); i += 2; continue; } out.push(sec[k] ? sec[k]() : ""); i++; }
  return head + chooser + out.join("");
}
const kpi = (l, v, m, tone, go_) => `<div class="card tile ${tone}" ${clk(go_)}><div class="lb">${l}</div><div class="v">${num(v)}</div><div class="mn">${m}</div></div>`;
function levelBars(ppl) {
  const lv = [...new Set(["L6", "L5", "L4", "L3", "L2", "L1", ...ppl.map(p => p.level)])], hi_ = S.cfg.nine.perfHi, md_ = S.cfg.nine.perfMid, RN = [`Rated ${hi_}+`, `Rated ${md_} to ${hi_}`, `Rated under ${md_}`], max = Math.max(1, ...lv.map(l => ppl.filter(p => p.level === l).length));
  return `<div class="lvl">${lv.map(l => { const g = ppl.filter(p => p.level === l), H = g.filter(p => perfBand(p) === "H"), M = g.filter(p => perfBand(p) === "M"), Lw = g.filter(p => perfBand(p) === "L");
    return `<div class="lrow"><span class="ll">${l}</span><span class="lbar" style="width:${Math.max(6, g.length / max * 100)}%">${[[H, "g", RN[0]], [M, "b", RN[1]], [Lw, "r", RN[2]]].map(([s, t, n]) => s.length ? `<span class="ls ${t}" style="flex:${s.length}" ${clk(() => drill(`${l} · ${n}`, "Level-wise", s))} ${listTip(`${l} · ${n}`, `${s.length} of ${g.length} at ${l}: ${nlist(byRisk(s), 3)}`, s)}>${s.length}</span>` : "").join("")}</span><b class="xs">${g.length}</b></div>`; }).join("")}<div class="legend"><span><i style="background:#2EBE78"></i>${RN[0]}</span><span><i style="background:#5B8FF0"></i>${RN[1]}</span><span><i style="background:#FF6B6B"></i>${RN[2]}</span></div></div>`;
}
function deptBars(ppl, inBox) {
  const key = p => inBox ? p.title.replace(/^Box owner · .*/, "Box owner") : p.fn; const ks = [...new Set(ppl.map(key))].map(k => ({ k, g: ppl.filter(p => key(p) === k) })).sort((a, b) => b.g.length - a.g.length); const max = Math.max(...ks.map(x => x.g.length), 1);
  return `<div class="hb">${ks.map(x => `<div class="r" ${clk(() => drill(x.k, inBox ? "Role mix" : "Department", x.g))} ${listTip(x.k, `${x.g.length} people · average rating ${rt(avg(x.g.map(cur)))}`, x.g)}><span class="l">${esc(x.k)}</span><span class="tr"><span class="f" style="width:${x.g.length / max * 100}%"></span></span><span class="vv">${x.g.length}</span></div>`).join("")}</div>`;
}
function balance(ppl) {
  const hi = ppl.filter(isHipo), lo = ppl.filter(isLopo), ang = +(Math.max(-7, Math.min(7, (lo.length - hi.length) / Math.max(1, lo.length + hi.length) * 10))).toFixed(1);
  const pan = (list, cls) => list.slice(0, 12).map((p, i) => `<span class="bd ${cls}" style="animation-delay:${i * 120}ms" title="${esc(p.name)}"></span>`).join("");
  return `<div class="seesaw" style="--ang:${ang}deg"><div class="beam"><button class="pan left" ${on(() => drill("HiPos", "HiPo · LoPo balance", hi))}><span class="pdots">${pan(hi, "hi")}</span><b>${hi.length}</b><span>HiPos</span></button><span class="bar"></span><button class="pan right" ${on(() => drill("Low performers", "HiPo · LoPo balance", lo))}><span class="pdots">${pan(lo, "lo")}</span><b>${lo.length}</b><span>Low performers</span></button></div><span class="fulcrum"></span></div><p class="xs faint" style="text-align:center;margin-top:34px">${hi.length >= lo.length * 2 ? "Tipped towards HiPos: protect and stretch them." : hi.length > lo.length ? "Slightly towards HiPos." : "Tipped towards low performance: clear plans needed."}</p>`;
}
function flow(ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), months = Array.from({ length: 12 }, (_, i) => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - 11 + i, 1); return d; });
  const J = months.map((d, i) => ppl.filter(p => { const j = addD(-p.joined); return j.getFullYear() === d.getFullYear() && j.getMonth() === d.getMonth(); }));
  const X = months.map(d => EXITS.filter(e => ids.has(e.box) && e.when.getFullYear() === d.getFullYear() && e.when.getMonth() === d.getMonth()));
  const mx = Math.max(1, ...J.map(x => x.length), ...X.map(x => x.length));
  return `<div class="flow">${months.map((d, i) => `<div class="fc"><span class="up" style="height:${J[i].length / mx * 46}px" ${clk(() => drill("Joined " + fmtM(d), "Joiners", J[i]))} ${flowTip(d, J[i], true)}>${J[i].length || ""}</span><span class="mid">${d.toLocaleDateString("en-IN", { month: "short" })}</span><span class="dn" style="height:${X[i].length / mx * 46}px" ${clk(() => { S.drawer = { type: "exits", title: "Left · " + fmtM(d), exits: X[i] }; render(); })} ${flowTip(d, X[i], false)}>${X[i].length || ""}</span></div>`).join("")}</div><div class="legend"><span><i style="background:#2EBE78"></i>Joined ${J.flat().length}</span><span><i style="background:#FF6B6B"></i>Left ${X.flat().length} (${X.flat().filter(e => e.tenM < 12).length} within 12 months)</span></div>`;
}
function boxActions(bx, ppl) {
  const A = [];
  bx.filter(b => boxRag(b) === "r").forEach(b => A.push([`Margin recovery plan with ${b.owner}`, `${b.n} is red: margin ${b.margin}%, ₹${b.rev} L per head`, "r"]));
  bx.filter(b => b.compa < S.cfg.th.compaLow).forEach(b => A.push([`Pay review for ${b.n}`, `Average pay at ${Math.round(b.compa * 100)}% of market`, "a"]));
  const hi = ppl.filter(p => flight(p) === "High"); if (hi.length) A.push([`Stay conversations with ${hi.length} people`, hi.slice(0, 3).map(p => p.name).join(", ") + (hi.length > 3 ? "…" : ""), "r"]);
  const ov = ppl.filter(p => p.over >= 3); if (ov.length >= 2) A.push(["Rebalance workload", `${ov.length} people above the hours threshold for 3+ weeks`, "a"]);
  const cr = ppl.filter(p => p.crit && !covered(p)); if (cr.length) A.push([`Name successors for ${cr.length} critical roles`, cr.slice(0, 3).map(p => p.name).join(", "), "a"]);
  const lo = ppl.filter(isLopo); if (lo.length) A.push([`Clear plans for ${lo.length} low performers`, "E2P where needed; coach the manager", "b"]);
  bx.filter(b => b.target - boxStats(b).hc >= 2).forEach(b => A.push([`Hire to target in ${b.n}`, `${boxStats(b).hc} of ${b.target}`, "b"]));
  return A.length ? `<div>${A.slice(0, 6).map(([t, s, tn]) => `<div class="act"><span class="ico ${tn}">${ic("bolt", 14)}</span><div class="tx"><b>${esc(t)}</b><span>${esc(s)}</span></div><div class="bt"><button class="btn sm" ${on(() => actionThis(t))}>Action this</button></div></div>`).join("")}</div>` : `<div class="allclear">${ic("chk", 16)} Nothing needed</div>`;
}
function boxHeads(bx) {
  const ms = HAS.margin ? Math.max(...BOXES.map(b => b.margin || 0)) : 1, orgM = avg(BOXES.map(b => b.margin));
  const W = 520, Hh = 230, x = m => 40 + m / (ms + 4) * (W - 60), y = r => Hh - 30 - (r - 2) / 3 * (Hh - 60);
  const scat = !HAS.margin ? `<p class="empty">Not connected yet: this chart plots box margin against team rating, and box margin is not in the database.</p>` : `<svg viewBox="0 0 ${W} ${Hh}" class="scat"><line x1="40" y1="${Hh - 30}" x2="${W - 10}" y2="${Hh - 30}" stroke="currentColor" opacity=".2"/><line x1="40" y1="10" x2="40" y2="${Hh - 30}" stroke="currentColor" opacity=".2"/><line x1="${x(orgM)}" y1="10" x2="${x(orgM)}" y2="${Hh - 30}" stroke="currentColor" opacity=".25" stroke-dasharray="3 4"/><text x="${x(orgM) + 4}" y="20" font-size="10" fill="currentColor" opacity=".6">org avg margin</text><text x="${W - 12}" y="${Hh - 12}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">Box margin % →</text><text x="12" y="16" font-size="10" fill="currentColor" opacity=".6">Team rating ↑</text>${bx.map(b => { const s = boxStats(b); return `<g class="sc-pt" ${clk(() => openBox(b))} ${ownerTip(b)}><circle cx="${x(b.margin)}" cy="${y(s.perf)}" r="${6 + s.hipo.length * 2.5}" class="r-${s.rag}"/><text x="${x(b.margin)}" y="${y(s.perf) - 10 - s.hipo.length * 2.5}" text-anchor="middle" font-size="10" fill="currentColor">${esc(first(b.owner))}</text></g>`; }).join("")}</svg>`;
  return card("Box owners at a glance", "Bubble size = HiPos · colour = box health", scat) + `<div class="grid g3">${bx.map(b => { const s = boxStats(b), oh = P_(b.owner);
    const bar = (l, v, mx, d, tn) => `<div class="bhb"><span class="xs muted">${l}</span><span class="tr"><span class="f ${tn}" style="width:${known(v) ? Math.min(100, v / mx * 100) : 0}%"></span></span><b class="xs">${known(v) ? d : "–"}</b></div>`;
    return `<div class="card bh" ${clk(() => profile(oh))}><div class="pn">${av(b.owner)}<div><b>${esc(b.owner)}</b><span>${esc(b.n)} ${known(b.rank) ? ` · rank #${b.rank}` : ""}</span></div>${ragChip(s.rag)}</div>
      ${bar("Box performance (margin)", b.margin, ms, b.margin + "%", b.margin >= orgM ? "g" : "a")}${bar("Team performance", s.perf, 5, rt(s.perf) + "/5", s.perf >= 3.4 ? "g" : "a")}${bar("Box owner's own rating", cur(oh), 5, rt(cur(oh)) + "/5", cur(oh) >= 4 ? "g" : "a")}${bar("HiPos", s.hipo.length, Math.max(1, s.hc), `${s.hipo.length} of ${s.hc}`, "g")}${bar("Comp rate vs market", b.compa, 1.2, Math.round(b.compa * 100) + "%", b.compa >= 0.95 ? "g" : "a")}</div>`; }).join("")}</div>`;
}

/* ---------- HRBP Tracker (v4 model, trust index removed) ---------- */
function tflags(h) {
  const out = [], L = LOGS.filter(l => !h || l.hrbp === h);
  L.forEach(l => { const s = tstat(l), t = TP.find(x => x.id === l.tp), du = tdue(l), who = l.conf ? "Confidential case" : l.emp;
    if (s === "overdue") out.push({ id: "f" + l.id, k: t.c === "C" ? "esc" : "raise", hrbp: l.hrbp, l, text: `${t.n} · ${who}`, why: `${-du} days overdue · ${CRIT[t.c]} · SLA ${t.slaTxt}` });
    else if (s === "open" && du <= 3) out.push({ id: "f" + l.id, k: "nudge", hrbp: l.hrbp, l, text: `${t.n} · ${who}`, why: du <= 0 ? "Due today" : `Due in ${du} days` }); });
  const g = {}; L.forEach(l => { const s = tstat(l); if ((s === "late" || s === "overdue") && -tdue(l) <= 90) (g[l.hrbp + "|" + l.tp] = g[l.hrbp + "|" + l.tp] || []).push(l); });
  Object.entries(g).filter(([, l]) => l.length >= 2).forEach(([k, l]) => out.push({ id: "p:" + k, k: "pattern", hrbp: l[0].hrbp, text: `${l[0].hrbp} · ${TP.find(t => t.id === l[0].tp).n} missed ${l.length}× in 90 days`, why: "A consistency issue, not a one-off" }));
  const O = { esc: 0, raise: 1, pattern: 2, nudge: 3 }; return out.filter(f => (S.flagSt[f.id] || "Open") !== "Closed").sort((a, b) => O[a.k] - O[b.k]);
}
const FK = { esc: ["ESCALATE NOW", "r"], raise: ["Raise today", "a"], pattern: ["Pattern · coach HRBP", "v"], nudge: ["Nudge", "b"] };
function pageTrackerV8() {
  const h = S.role === "hrbp" ? ROLE().who : S.trkH; const R = S.rhythm; const L = LOGS.filter(l => !h || l.hrbp === h), cl = L.filter(l => tstat(l) !== "open");
  let F = asBefore(() => tflags(h)); if (R === "daily") F = F.filter(f => ["esc", "raise", "nudge"].includes(f.k)); if (R === "monthly") F = F.filter(f => ["pattern", "esc"].includes(f.k)); if (R === "quarterly") F = F.filter(f => ["esc", "pattern"].includes(f.k));
  const openCrit = L.filter(l => tstat(l) === "overdue" && TP.find(t => t.id === l.tp).c === "C").length, due7 = L.filter(l => tstat(l) === "open" && tdue(l) <= 7).length;
  const RH = { daily: "Each HRBP clears due, overdue and nudged items.", weekly: "Team huddle: all flags and the stage heat map.", monthly: "HRBP Lead 1:1: patterns and the gap log.", quarterly: "Leadership review: escalations and patterns." };
  const pbRows = SIGCAT.filter(s => prioOf(s.n, "hrbp") === S.pbFilter || S.pbFilter === "All").filter(s => s.n !== "Teams status tracking");
  const sec = {
    vitals: () => `<div class="grid g5">${kpi("On time", pctT(pct(cl.filter(l => tstat(l) === "ontime").length, cl.length)), `${cl.length} touchpoints closed`, "b", () => { })}${kpi("Open critical misses", openCrit, openCrit ? "Escalate to CHRO today" : "Clear", openCrit ? "r" : "g", () => { })}${kpi("Due this week", due7, "Open touchpoints", due7 ? "a" : "g", () => { })}${kpi("Repeat patterns", tflags(h).filter(f => f.k === "pattern").length, "Missed 2× in 90 days", "v", () => { })}${kpi("Open gap actions", S.gaps.filter(g => g.st !== "Closed" && (!h || g.owner === h)).length, "30-day re-check", "a", () => { })}</div>`,
    heat: () => card("Stage heat map", "On-time % by lifecycle stage · where each HRBP slips", `<table class="heatt"><thead><tr><th>HRBP</th>${STAGES.map(s => `<th>${s[1]}</th>`).join("")}</tr></thead><tbody>${(h ? [h] : HRBPS).map(x => `<tr><td><b class="sm">${x}</b></td>${STAGES.map(([sid, sn]) => { const LL = LOGS.filter(l => l.hrbp === x && TP.find(t => t.id === l.tp).st === sid && tstat(l) !== "open"); const v = LL.length ? pct(LL.filter(l => tstat(l) === "ontime").length, LL.length) : null;
      return `<td><span class="hc ${v == null ? "n" : v >= 90 ? "g" : v >= 70 ? "a" : "r"}" ${clk(() => goDetail("tdetail", { view: { hrbp: x, stage: sid } }))} ${trkTip(x, sid, sn, v, LL)}>${v == null ? "—" : v + "%"}</span></td>`; }).join("")}</tr>`).join("")}</tbody></table>`),
    flags: () => card(`Action flags · ${F.filter(f => !doneKey(f.id, f.l)).length}`, `Sorted by severity · ${R} view`, F.length ? `<div>${F.slice(0, S.x.flAll ? 999 : 6).map(f => { const dk = doneKey(f.id, f.l); return `<div class="act ${dk ? "isdone" : ""}"><span class="ico ${FK[f.k][1]}">${ic(f.k === "esc" ? "bell" : f.k === "nudge" ? "bolt" : "flag", 14)}</span><div class="tx"><div>${chip(FK[f.k][0], FK[f.k][1])} <b>${esc(f.text)}</b></div><span>${esc(f.why)} · ${f.hrbp}${f.k === "esc" && f.l ? " · escalate to " + TP.find(t => t.id === f.l.tp).esc : ""}</span></div><div class="bt">${dk ? doneBtns(dk, f.text) : f.k === "pattern" ? `<button class="btn ghost sm" ${on(() => { S.modal = { type: "gap", f }; render(); })}>Log gap</button><button class="btn sm" ${on(() => { S.flagSt[f.id] = "Closed"; persist(); render(); })}>Resolve</button>` : `<button class="btn sm" ${on(() => markDone(f.id, f.l, false, "Touchpoint done: " + f.text, "Marked done"))}>Mark done</button>`}</div></div>`; }).join("")}</div>${F.length > 6 ? `<button class="link" ${on(() => { S.x.flAll = !S.x.flAll; render(); })}>${S.x.flAll ? "Show fewer" : `Show all ${F.length}`}</button>` : ""}` : `<div class="allclear">${ic("chk", 16)} No flags in this view</div>`),
    gaps: () => foldCard("gaps", `Gap action log · ${S.gaps.filter(g => !h || g.owner === h).length}`, "Root cause → action → owner → 30-day re-check, so the same gap doesn't return", () => `<table class="tbl"><thead><tr><th>Gap</th><th>Root cause</th><th>Action</th><th>Owner</th><th>Re-check</th><th>Status</th><th></th></tr></thead><tbody>${S.gaps.length ? "" : `<tr><td colspan="7" class="empty">No gaps logged yet.</td></tr>`}${S.gaps.filter(g => !h || g.owner === h).map(g => `<tr><td><b class="sm">${esc(g.gap)}</b><div class="xs faint">Opened ${esc(g.opened)}</div></td><td class="xs">${esc(g.root)}</td><td class="xs">${esc(g.act)}</td><td class="sm">${esc(g.owner)}</td><td class="sm">${esc(g.recheck)}</td><td>${chip(g.st, g.st === "Closed" ? "g" : g.st === "Reopened" ? "r" : g.st === "Re-check due" ? "a" : "")}</td><td style="white-space:nowrap">${g.st !== "Closed" ? `<button class="btn ghost sm" ${on(() => { g.st = "Closed"; persist(); render(); })}>Passed</button> <button class="btn ghost sm" ${on(() => { g.st = "Reopened"; persist(); render(); })}>Reopen</button>` : ""}</td></tr>`).join("")}</tbody></table>`),
    playbook: () => foldCard("pb", `Signal playbook · ${pbRows.length}`, "From the FieldSense prioritisation sheet · what the HRBP does for each signal", () => `<table class="tbl"><thead><tr><th>HRBP</th><th>Signal</th><th>Why</th><th>Source</th><th>What the HRBP does</th></tr></thead><tbody>${pbRows.map(s => `<tr><td>${prChip(prioOf(s.n, "hrbp"))}</td><td><b class="sm">${esc(s.n)}</b></td><td class="xs">${esc(s.why) || "—"}</td><td class="xs muted">${esc(s.src) || "—"}</td><td class="xs">${esc(s.do) || "—"}</td></tr>`).join("")}</tbody></table>`, seg([["P0", "Act now"], ["P1", "This cycle"], ["P2", "Keep an eye"], ["All", "All"]], S.pbFilter, v => { S.pbFilter = v; S.x.fpb = true; })),
    combos: () => foldCard("combos", `Combination playbook · ${COMBOS.length}`, "When signals stack up · person and team level", () => `<table class="tbl"><thead><tr><th>HRBP</th><th>Combination</th><th>What it adds up to</th><th>What the HRBP does</th><th>Action type</th></tr></thead><tbody>${COMBOS.map(c => `<tr><td>${prChip(prioOf(c.n, "hrbp"))}</td><td class="xs"><b>${esc(c.n)}</b>${c.team ? " " + chip("Team", "v") : ""}</td><td class="xs">${esc(c.means) || "—"}</td><td class="xs">${esc(c.do) || "—"}</td><td class="xs muted">${esc(c.act || c.tag) || "—"}</td></tr>`).join("")}</tbody></table>`),
  };
  return hdr("HRBP Tracker", L.length ? `${pct(cl.filter(l => tstat(l) === "ontime").length, cl.length)}% of touchpoints on time · ${openCrit} critical item${openCrit === 1 ? "" : "s"} overdue.` : "No touchpoints logged yet.", "Every lifecycle touchpoint has an SLA, a standard and an escalation owner. Signals come with the guideline for what to do.",
    `${S.role !== "hrbp" ? `<label class="persona">HRBP ${sel(S.trkH, [["", "All HRBPs"], ...HRBPS.map(x => [x, x])], v => S.trkH = v, "HRBP")}</label>` : ""}<button class="btn ghost sm" ${on(() => { S.drawer = { type: "tps" }; render(); })}>${ic("clip", 14)}Touchpoint standards</button>`)
    + `<div class="rhythm"><span class="xs faint">REVIEW RHYTHM</span>${seg([["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"], ["quarterly", "Quarterly"]], R, v => S.rhythm = v)}<span class="xs muted">${RH[R]}</span></div>`
    + ordered("tracker").map(k => sec[k] ? sec[k]() : "").join("");
}

/* ---------- My settings ---------- */
function pageSettings() {
  const th = [["dark", "Luminous dark", "linear-gradient(135deg,#070d20,#1a1446)"], ["light", "Light glass", "linear-gradient(135deg,#eef2fb,#efe4ff)"], ["contrast", "High contrast", "#000"]];
  const P = S.prefs, set = (k, v) => { P[k] = v; persist(); };
  return hdr("My settings", "Make FieldSense yours.", "Saved in this browser.")
    + card("Colour layout", "All from the FieldAssist palette. Red, amber and green always mean the same thing.", `<div class="themes">${th.map(([k, n, bg]) => `<button class="theme ${P.theme === k ? "on" : ""}" ${on(() => { set("theme", k); render(); })}><div style="background:${bg}"></div>${n}</button>`).join("")}</div>`)
    + `<div class="grid g2">${card("Behaviour", "", `<div class="rows"><div><span class="sm">Ambient motion</span>${swt(P.motion, v => P.motion = v, "")}</div><div><span class="sm">Rolling numbers and growing bars</span>${swt(P.countup, v => P.countup = v, "")}</div></div>`)}
      ${card("Defaults", "", `<div class="rows"><div><span class="sm">Landing page</span>${sel(P.landing, [["", "My Compass"], ...visTabs().map(t => [t.id, t.n])], v => set("landing", v), "Landing")}</div><div><span class="sm">Organisation view opens on</span>${sel(P.orgView, ORG_VIEWS.filter(x => x[0] !== "bve"), v => { set("orgView", v); S.orgView = v; }, "Org view")}</div><div><span class="sm">Email digest</span>${sel(P.digest, ["Daily", "Weekly", "Off"], v => set("digest", v), "Digest")}</div></div>`)}</div>`;
}

/* ---------- Admin ---------- */
const ASEC = [["pages", "Pages & tabs"], ["signals", "Signal priorities"], ["users", "Users, roles & boxes"], ["boxes", "Box structure (Bridge)"], ["defs", "Definitions"], ["tps", "Touchpoints"], ["data", "Data sources"], ["backlog", "Ask backlog"], ["audit", "Audit log"]];
function move(list, i, d) { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; persist(); }
function pageAdminV8() {
  const a = S.adm; let b = "";
  if (a === "pages") {
    const tabs = S.cfg.tabs, secs = S.cfg.sections[S.admPage] || [];
    b = card("Tabs", "Reorder, rename, show or hide, and choose which roles see each tab", `<table class="tbl"><thead><tr><th>Order</th><th>Name</th><th>Admin</th><th>CXO</th><th>Manager</th><th>HRBP</th><th>Visible</th></tr></thead><tbody>${tabs.map((t, i) => `<tr><td style="white-space:nowrap"><button class="iconb" aria-label="Move up" ${on(() => { move(tabs, i, -1); audit("Moved tab " + t.n); render(); })}>${ic("up", 13)}</button><button class="iconb" aria-label="Move down" ${on(() => { move(tabs, i, 1); audit("Moved tab " + t.n); render(); })}>${ic("dn", 13)}</button></td><td><input class="inp wide" value="${esc(t.n)}" aria-label="Tab name" data-blur="${on(e => { if (e.target.value && e.target.value !== t.n) { audit(`Renamed tab “${t.n}” to “${e.target.value}”`); t.n = e.target.value; persist(); render(); } }).match(/\d+/)[0]}"></td>${["admin", "cxo", "mgr", "hrbp"].map(r => `<td><input type="checkbox" ${t.roles.includes(r) ? "checked" : ""} aria-label="${r}" data-chg="${on(e => { t.roles = e.target.checked ? [...t.roles, r] : t.roles.filter(x => x !== r); persist(); audit("Access changed for " + t.n); render(); }).match(/\d+/)[0]}"></td>`).join("")}<td>${swt(t.on, v => { t.on = v; audit(`${v ? "Showed" : "Hid"} ${t.n}`); }, "")}</td></tr>`).join("")}</tbody></table><div style="margin-top:12px"><button class="btn ghost sm" ${on(() => { S.cfg.tabs = DEFAULT_TABS.map(t => ({ ...t })); persist(); render(); })}>Reset tabs</button></div>`)
      + card("Page sections", "Structure each page: order and visibility of its sections", `<div style="margin-bottom:12px">${seg(Object.keys(S.cfg.sections).map(k => [k, (DEFAULT_TABS.find(t => t.id === k) || { n: k }).n]), S.admPage, v => S.admPage = v)}</div><div class="rows">${secs.map((s, i) => `<div><span style="display:flex;gap:6px;align-items:center"><button class="iconb" ${on(() => { move(secs, i, -1); render(); })}>${ic("up", 13)}</button><button class="iconb" ${on(() => { move(secs, i, 1); render(); })}>${ic("dn", 13)}</button><b class="sm">${esc(s.n)}</b></span>${swt(s.on, v => { s.on = v; audit(`${v ? "Showed" : "Hid"} ${s.n} on ${S.admPage}`); }, "")}</div>`).join("")}</div>`);
  }
  if (a === "signals") {
    const opt = ["P0", "P1", "P2", "Do not use"]; const pr = (n, r) => sel(prioOf(n, r), opt, v => { S.cfg.prio[n] = { ...(S.cfg.prio[n] || {}), [r]: v }; persist(); audit(`${n}: ${r} → ${v}`); }, n + " " + r);
    b = card("Signal priorities", "From the FieldSense prioritisation sheet · drives what each Compass shows. “Do not use” hides a signal for that role.", `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Signal</th><th>CXO</th><th>Manager</th><th>HRBP</th><th>Main data source</th></tr></thead><tbody>${SIGCAT.map(s => `<tr><td><b class="sm">${esc(s.n)}</b>${s.n === "Teams status tracking" ? `<div class="xs" style="color:var(--r)">Dropped: breaks Guardrail 1</div>` : ""}</td><td>${pr(s.n, "cxo")}</td><td>${pr(s.n, "mgr")}</td><td>${pr(s.n, "hrbp")}</td><td class="xs muted">${esc(s.src) || "—"}</td></tr>`).join("")}</tbody></table></div>`)
      + card("Combinations", "Person and team-level", `<table class="tbl"><thead><tr><th>Combination</th><th>CXO</th><th>Manager</th><th>HRBP</th></tr></thead><tbody>${COMBOS.map(c => `<tr><td class="xs"><b>${esc(c.n)}</b></td><td>${pr(c.n, "cxo")}</td><td>${pr(c.n, "mgr")}</td><td>${pr(c.n, "hrbp")}</td></tr>`).join("")}</tbody></table>`);
  }
  if (a === "users") b = card("Users & roles", "Role decides the Compass and the data scope", `<table class="tbl"><thead><tr><th>User</th><th>Role</th><th>Sees</th></tr></thead><tbody>${[[ME.name, "Admin", "Everything"], ...CXOS.map(c => [c.n, "CXO", "Own reporting tree · " + c.fn]), ...[...new Set(BOXES.map(x => x.owner))].map(o => [o, "Manager", "Own team · " + BOXES.filter(x => x.owner === o).map(x => x.n).join(", ")]), ...HRBPS.map(h => [h, "HRBP", boxesOfHrbp(h).map(x => x.n).join(", ")])].map(r => `<tr><td><b class="sm">${r[0]}</b></td><td>${chip(r[1], r[1] === "Admin" ? "v" : "b")}</td><td class="xs muted">${esc(r[2])}</td></tr>`).join("")}</tbody></table>`)
    + card("HRBP ↔ box assignment", "HRBP Compass dropdowns follow these boxes", `<div class="rows">${BOXES.map(x => `<div><span class="sm">${esc(x.n)}</span>${sel(x.hrbp, HRBPS, v => { audit(`${x.n} → HRBP ${v}`); x.hrbp = v; }, "HRBP for " + x.n)}</div>`).join("")}</div>`);
  if (a === "boxes") b = card("Box structure", "Built from the box on each employee record, or the sub-vertical where no box is set. Margin, rank, target and impact appear once Bridge is connected.", `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Box</th><th>Box owner</th><th>CXO</th><th>Rank</th><th>Status</th><th>Target</th><th>Impact</th><th>Criticality</th></tr></thead><tbody>${BOXES.map(x => `<tr><td><b class="sm">${esc(x.n)}</b></td><td class="sm">${esc(x.owner)}</td><td class="xs muted">${esc(x.cxo)}</td><td>${known(x.rank) ? "#" + x.rank : "–"}</td><td>${sel(boxRag(x), [["n", "Not set"], ["g", "Green"], ["a", "Amber"], ["r", "Red"]], v => askReason(`${x.n} status`, () => { S.ov["box:" + x.id] = v; }), "Status")}</td><td><input class="inp" type="number" value="${known(x.target) ? x.target : ""}" data-blur="${on(e => { x.target = +e.target.value; audit(`${x.n} target → ${x.target}`); render(); }).match(/\d+/)[0]}"></td><td>${sel(x.impact || "", [["", "–"], "H", "M", "L"], v => x.impact = v, "Impact")}</td><td>${sel(x.crit || "", [["", "–"], "H", "M", "L"], v => x.crit = v, "Criticality")}</td></tr>`).join("")}</tbody></table></div>`);
  if (a === "defs") { const t = S.cfg.th, inp = (k, step) => `<input class="inp" type="number" step="${step || 1}" value="${t[k]}" data-blur="${on(e => { t[k] = +e.target.value; persist(); audit(`${k} → ${t[k]}`); render(); }).match(/\d+/)[0]}">`;
    b = card("Definitions", "One definition per metric, used everywhere and by Ask FieldSense", `<div class="rows"><div><span class="sm">HiPo from (current performance rating)<span class="xs muted" style="display:block">HiPo: ${HIPO_RULE()}. The latest completed rating is used exactly as recorded. Potential is not used. ${orgP().filter(isHipo).length} people today.</span></span><input class="inp" type="number" step="0.1" min="1" max="5" aria-label="HiPo from" value="${t.hipo}" data-blur="${on(e => { const v = +e.target.value; if (!(v >= 1 && v <= 5)) { toast("Enter a rating from 1 to 5"); render(); return; } t.hipo = v; persist(); audit(`HiPo from → ${v}`); render(); }).match(/\d+/)[0]}"></div><div><span class="sm">Flight risk High from (score 0–100)</span>${inp("high")}</div><div><span class="sm">Flight risk Medium from (score 0–100)</span>${inp("watch")}</div><div><span class="sm">Box paid below market under (compa-ratio)</span>${inp("compaLow", .01)}</div><div><span class="sm">Box under heavy workload from (% overloaded)</span>${inp("overloadBox")}</div><div><span class="sm">Flight risk comes from</span><span class="xs muted">The attrition risk score on the employee record</span></div></div>`); }
  if (a === "tps") b = card("Touchpoint library", `${TP.length} touchpoints · SLA, standard and escalation owner`, `<table class="tbl"><thead><tr><th>Stage</th><th>Touchpoint</th><th>SLA</th><th>Criticality</th><th>Escalation</th></tr></thead><tbody>${TP.map(t => `<tr><td class="xs muted">${STAGES.find(s => s[0] === t.st)[1]}</td><td><b class="sm">${t.n}</b>${t.conf ? " " + chip("Confidential", "v") : ""}<div class="xs faint">${esc(t.std)}</div></td><td class="xs">${t.slaTxt}</td><td>${chip(CRIT[t.c], t.c === "C" ? "r" : t.c === "H" ? "a" : "")}</td><td class="xs">${t.esc}</td></tr>`).join("")}</tbody></table>`);
  if (a === "data") b = card("Data sources", "What is feeding FieldSense today", `<table class="tbl"><thead><tr><th>Source</th><th>Brings in</th><th>Status</th></tr></thead><tbody>${[["Employee database", `People, managers, levels, ratings, potential, flight risk, 9-box · ${PEOPLE.length} people`, "Connected", "g"], ["Open positions", `${HIRES.length} open`, "Connected", "g"], ["Actions and comments", "HRBP actions and notes on employees", "Connected", "g"], ["Bridge", "Margin, revenue per head, rank, target headcount", HAS.margin ? "Connected" : "Not connected yet", HAS.margin ? "g" : "a"], ["Keka", "Leave, praise, pay vs. band, documents, manager changes", HAS.leave || HAS.compa ? "Connected" : "Not connected yet", HAS.leave || HAS.compa ? "g" : "a"], ["Microsoft Viva Insights", "After-hours and meeting load (totals)", "Not connected yet", "a"], ["Hiring system", "IJP status, pipeline stage, referrals", "Not connected yet", "a"], ["Asana / GitHub", "Blocked time", "Not connected yet", "a"], ["Microsoft Teams presence", "Not used: breaks Guardrail 1", "Dropped", "r"]].map(r => `<tr><td><b class="sm">${r[0]}</b></td><td class="xs">${r[1]}</td><td>${chip(r[2], r[3], true)}</td></tr>`).join("")}</tbody></table><div style="margin-top:12px;display:flex;gap:8px"><button class="btn sm" ${on(() => HOOK.nav("/admin"))}>Upload or edit employee data</button><button class="btn ghost sm" ${on(() => HOOK.nav("/overview"))}>Previous dashboard pages</button></div>`);
  if (a === "backlog") b = card("Questions Ask FieldSense couldn't answer", "The development roadmap", `<table class="tbl"><thead><tr><th>Question</th><th>Times</th><th>Why</th><th>Status</th></tr></thead><tbody>${(S.backlog.length ? S.backlog : []).map(r => `<tr><td class="sm"><b>${esc(r.q)}</b><div class="xs faint">${esc(r.role)}</div></td><td>${r.n}</td><td class="xs muted">${esc(r.why)}</td><td>${chip(r.st, "v")}</td></tr>`).join("")}</tbody></table>`);
  if (a === "audit") b = card("Audit log", "Every override, reason, setting and page change", S.audit.length ? `<table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead><tbody>${S.audit.map(r => `<tr><td class="xs">${esc(r.t)}</td><td class="sm">${esc(r.who)}</td><td class="sm">${esc(r.m)}</td></tr>`).join("")}</tbody></table>` : `<p class="empty">No changes yet. Change a 9-box segment, a work status or a tab, and it appears here.</p>`);
  return hdr("Admin", "Configure FieldSense without code.", "Admins only. Layout and settings on this page apply to this browser.")
    + `<div class="adm"><nav class="anav" aria-label="Admin sections">${ASEC.map(([k, n]) => `<button class="${a === k ? "on" : ""}" ${on(() => { S.adm = k; render(); })}>${n}</button>`).join("")}</nav><div style="display:flex;flex-direction:column;gap:20px;min-width:0">${b}</div></div>`;
}

/* ================= v8 · drill-down pages, employee page, signals, Ask ================= */
const DASHN = { cxo: "CXO Compass", mgr: "Manager Compass", hrbp: "HRBP Compass", box: "Box Structure", tracker: "HRBP Tracker" };
const dashScope = () => scopeFor(["cxo", "mgr", "hrbp"].includes(S.dash) ? S.dash : S.dash === "tracker" ? "hrbp" : "box");
const backBtn = () => `<button class="btn ghost sm" ${on(goBack)}>${ic("arrow", 13).replace("<svg", '<svg style="transform:rotate(180deg)"')}Back</button>`;
const crumb = (...xs) => `<a class="lk" ${on(() => go(S.dash))}>${esc(DASHN[S.dash] || "Home")}</a>${xs.map(x => ` › ${esc(x)}`).join("")}`;
const plink = p => !p ? "–" : `<a class="plink" ${on(() => profile(p))}>${esc(p.name)}</a>`;
const plinks = (list, n = 6) => list.slice(0, n).map(plink).join(", ") + (list.length > n ? ` <span class="faint">+${list.length - n} more</span>` : "");

/* ---------- shared legend so every status has a title ---------- */


/* ---------- why a person is flagged: every firing flight signal explains the score ---------- */
function whyOf(p) { const role = prioKey(), out = []; let conf = 0;
  [...FLIGHT, ...OTHER].forEach(([n, f, d]) => { if (!f(p)) return; if (HRBP_ONLY.has(n) && role !== "hrbp") { conf++; return; } const pr = prioOf(n, role); if (pr === "Do not use" && !FLIGHT.some(x => x[0] === n)) return; out.push({ n, d: d(p), pr: pr === "Do not use" ? "–" : pr }); });
  if (isAtRisk(p) && known(p.risk)) out.push({ n: "Flight risk score", d: `Risk score ${p.risk}/100`, pr: "P0" });
  if (isAtRisk(p) && p.drivers.length) out.push({ n: "Risk drivers", d: `Drivers: ${p.drivers.join(", ")}`, pr: "P0" });
  if (isLopo(p)) out.push({ n: "Low rating", d: `Rated ${rt(cur(p))}`, pr: "P1" });
  out.sort((a, b) => (a.pr === "–" ? "P9" : a.pr).localeCompare(b.pr === "–" ? "P9" : b.pr)); return { out, conf }; }
/* ---------- tables with column titles ---------- */
function boxTable(list) {
  if (!list.length) return `<p class="empty">No boxes here right now.</p>`;
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Box</th><th>Box owner</th><th>People / target</th><th>Box health</th><th>Margin</th><th>Revenue per head</th><th>Pay vs. band</th><th>High flight risk</th><th>Medium flight risk</th></tr></thead><tbody>${list.map(b => { const s = boxStats(b);
    return `<tr class="click" ${clk(() => drill(b.n, `Everyone in the box · box owner ${b.owner}`, s.m))}><td><b class="sm">${esc(b.n)}</b></td><td class="sm">${plink(P_(b.owner))}</td><td>${s.hc}${known(b.target) ? " / " + b.target : ""}</td><td>${ragChip(s.rag)}</td><td>${pctT(b.margin)}</td><td>${known(b.rev) ? `₹${b.rev} L` : "–"}</td><td class="${b.compa < S.cfg.th.compaLow ? "late" : ""}">${band(b.compa)}</td><td>${s.high.length}</td><td>${s.watch.length}</td></tr>`; }).join("")}</tbody></table></div><p class="xs faint" style="margin-top:8px">Box health: ${chip("Green", "g", true)} margin 20%+ ${chip("Amber", "a", true)} margin 12–20% ${chip("Red", "r", true)} margin under 12% or revenue under ₹30 L per head. Click a box to see its people.</p>`;
}
function exitTable(list) {
  if (!list.length) return `<p class="empty">No exits here.</p>`;
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Name</th><th>Box</th><th>Left on</th><th>Time in role</th><th>Critical role</th><th>HiPo</th><th>Exit theme</th></tr></thead><tbody>${list.map(e => `<tr><td><b class="sm">${esc(e.name)}</b></td><td class="sm">${esc(boxOf(e.box).n)}</td><td class="sm">${fmtD(e.when)}</td><td>${known(e.tenM) ? e.tenM + " months" : "–"}</td><td>${e.crit ? chip("Yes", "r") : "No"}</td><td>${e.hipo ? chip("Yes", "v") : "No"}</td><td class="sm">${esc(e.theme)}</td></tr>`).join("")}</tbody></table></div>`;
}
/* ---------- the 43 signals from the prioritisation sheet, detected on the data ---------- */
const stuck3 = p => p.rat.slice(1).every(r => r === 3);
const SIGDET = {
  "Manager changed recently": { p: p => p.mgrChg != null && p.mgrChg <= 90 },
  "Flight risk score (High / Watch)": { p: p => isAtRisk(p) },
  "Flight risk score (High / Watch)- Hipo": { p: p => isHipo(p) && isAtRisk(p) },
  "Rating trend: drop of 1+": { p: p => prev(p) - cur(p) >= 1 },
  "Off-cycle increment letter download": { p: p => p.incDl },
  "HiPo: no promotion in 24 months or underpaid": { p: p => isHipo(p) && (p.promoM >= 24 || p.compa < .9) },
  "Internal application declined": { p: p => p.ijp },
  "Leave not taken in 6 months": { p: p => p.leave > 180 },
  "After-hours overload for 3+ weeks": { p: p => p.over >= 3 },
  "Health risk- mental/ physical/ emotional- HRBP generated signal": { p: p => p.health },
  "Not recognised in 6 months": { p: p => p.recog > 180 },
  "CSM overloaded (accounts / escalations above team average)": { p: p => ["ka", "sup"].includes(p.box) && p.over >= 2 },
  "New joiner behind ramp or not connected by day 60": { p: p => p.ramp === "behind" || (p.joined > 60 && p.joined < 120 && p.connected === false) },
  "Return from long leave": { p: p => workOf(p) === "On long leave" },
  "Rating stuck at 3 for 3+ cycles": { p: stuck3 },
  "Exit interview themes": { x: ex => ex },
  "Early attrition (exits within 6 or 12 months)": { x: ex => ex.filter(e => e.tenM < 12) },
  "Manager effectiveness (four checks)": { b: bx => bx.filter(b => EXIT_MGR(b.id) >= 1 || PSYCH[b.id] < 55) },
  "Recognition same-set bias": { b: bx => bx.filter(b => { const m = membersOf(b.id); return pct(m.filter(p => p.recog > 180).length, m.length) >= 40; }) },
  "Strain: hours vs goal progress (team)": { b: bx => bx.filter(b => b.energy < 55 && membersOf(b.id).some(p => p.over >= 3)) },
  "Out-of-hours on-call pages": { p: p => ["plat", "mob", "dms"].includes(p.box) && p.over >= 2 },
  "Fairness parity (gender, location, team)": { b: bx => bx.filter(b => PSYCH[b.id] < 52) },
  "Attention equity (perceived fairness)": { b: bx => bx.filter(b => PSYCH[b.id] < 55) },
  "Psychological safety": { b: bx => bx.filter(b => PSYCH[b.id] < 55) },
  "Blocked time (Asana / PR review wait)": { b: bx => bx.filter(b => (BLOCKED[b.id] || 0) >= 5) },
  "Internal mobility and fill rate": { p: p => !!p.prevBox, good: 1 },
  "Hit rate (were leavers flagged?)": { x: ex => ex.filter(e => e.crit || e.hipo) },
  "Learning applied rate": { p: p => cur(p) > prev(p), good: 1 },
  "Initiatives taken up": { p: p => cur(p) >= 4 && p.recog < 90, good: 1 },
  "Peer-tagged ownership": { p: p => p.recog < 60, good: 1 },
  "Self-started work": { p: p => isHipo(p) && p.over < 3, good: 1 },
  "Rating stability": { p: p => p.rat.every(r => r === p.rat[0]) },
  "Teams status tracking": { p: p => p.over >= 3 },
  "box performance mapping with team perf rating - impact x perf": { b: bx => bx },
  "critical people- growth trajectory": { p: p => p.crit && !p.growth },
  "critical people- high quality work": { p: p => p.crit && cur(p) >= 4, good: 1 },
  "talent density in critical roles (perf rating in critical roles)": { p: p => p.crit && cur(p) >= 4, good: 1 },
  "Succession pipeline for critical roles": { p: p => p.crit && !covered(p) },
};
const SIG_NEED = { "Manager changed recently": "mgrChg", "Rating trend: drop of 1+": "prev", "Off-cycle increment letter download": "incDl", "HiPo: no promotion in 24 months or underpaid": "hipoPay", "Internal application declined": "ijp", "Leave not taken in 6 months": "leave", "After-hours overload for 3+ weeks": "over",
  "Health risk- mental/ physical/ emotional- HRBP generated signal": "health", "Not recognised in 6 months": "recog", "CSM overloaded (accounts / escalations above team average)": "over", "New joiner behind ramp or not connected by day 60": "ramp", "Return from long leave": "leave", "Rating stuck at 3 for 3+ cycles": "prev", "Manager effectiveness (four checks)": "psych", "Recognition same-set bias": "recog",
  "Strain: hours vs goal progress (team)": "over", "Out-of-hours on-call pages": "over", "Fairness parity (gender, location, team)": "psych", "Attention equity (perceived fairness)": "psych", "Psychological safety": "psych", "Blocked time (Asana / PR review wait)": "stuck", "Internal mobility and fill rate": "boxHist", "Learning applied rate": "prev", "Initiatives taken up": "recog", "Peer-tagged ownership": "recog",
  "Self-started work": "over", "Rating stability": "prev", "Teams status tracking": "over", "Exit interview themes": "themes" };
const SRC_N = { mgrChg: "manager-change dates (Keka)", prev: "an earlier cycle's ratings", incDl: "document logs (Keka)", hipoPay: "promotion dates or pay vs. band", ijp: "internal application status", leave: "leave data (Keka)", over: "after-hours data (Viva Insights)", health: "HRBP wellbeing flags", recog: "praise data (Keka)", ramp: "new-joiner feedback scores", psych: "employee survey scores", stuck: "GitHub or Asana", boxHist: "box history", themes: "exit interview themes", margin: "box margin and revenue (Bridge)", compa: "pay vs. band", load: "leave, after-hours or wellbeing data", star: "promotion, pay and recognition data", logs: "HRBP touchpoint logs", atl: "involuntary-exit records" };
const needs = k => `Not connected yet: needs ${SRC_N[k] || "a data source"}`;
function sigRows(role, ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), ex = EXITS.filter(e => ids.has(e.box));
  return SIGCAT.map(s => { const pr = prioOf(s.n, role); if (pr === "Do not use" || (HRBP_ONLY.has(s.n) && role !== "hrbp")) return null; const d = SIGDET[s.n] || {};
    const r = { s, pr, good: d.good };
    if (SIG_NEED[s.n] && !HAS[SIG_NEED[s.n]]) { r.n = null; return r; }
    if (d.p) { r.people = ppl.filter(d.p); r.n = r.people.length; } else if (d.b) { r.boxes = d.b(bx); r.n = r.boxes.length; } else if (d.x) { r.exits = d.x(ex); r.n = r.exits.length; } else { r.n = null; }
    return r; }).filter(Boolean);
}
function openSig(r) { const t = r.s.n.replace("- HRBP generated signal", ""); r.people ? drill(t, "Signal · " + r.pr, r.people, { note: r.s.do }) : r.boxes ? drillBoxes(t, "Signal · " + r.pr, r.boxes) : r.exits ? drillExits(t, "Signal · " + r.pr, r.exits) : toast(needs(SIG_NEED[r.s.n])); }
/* ================= Ask FieldSense: role-aware answers from the data ================= */
const mgrEx = () => d0.defaults.mgr, hrEx = () => d0.defaults.hrbp;
const QBANK = {
  mgr: ["What people goals should I set for this quarter?", "What people goals should I set for the next 6 months?", "What should be my immediate action?", "What should concern me the most?", "What are my highs and lows?", "Who should I recognise this month?", "Who is at risk of leaving, and why?", "Who in my team is quietly disengaging?", "Who is ready for a bigger role?", "How should I prepare for my 1:1s this week?"],
  cxo: [`What goal should I assign to ${mgrEx()}?`, `What goal should I assign to ${first(hrEx())}?`, "What people goals should my leadership team own this half?", "What should be my immediate action?", "What should concern me the most?", "What are my highs and lows?", "Which box needs my attention first?", "Are my critical people paid fairly?", "Where are we losing talent, and why?", "Which managers need support?"],
  hrbp: ["What people goals should I set for my portfolio this quarter?", `What goal should I assign to ${mgrEx()}?`, "What should be my immediate action?", "What should concern me the most?", "What are my highs and lows?", "Which interventions should I run first this week?", "Which managers need coaching?", "Who are the quiet quitters in my boxes?", "Which touchpoints are overdue?", "Which lifecycle stage is weakest?"],
};
const norm = s => s.toLowerCase().replace(/aa/g, "a").replace(/[^a-z ]/g, " ");
function personInQ(q) { const n = norm(q); const ALLP = [...PEOPLE, ...STUBS], full = ALLP.find(p => n.includes(norm(p.name).trim())); if (full) return full;
  const hits = ALLP.filter(p => new RegExp(`\\b${norm(first(p.name)).trim()}\\b`).test(n)); return hits.sort((a, b) => reportsOf(b.name).length - reportsOf(a.name).length || (HRBPS.includes(b.name) ? 1 : 0) - (HRBPS.includes(a.name) ? 1 : 0))[0] || (HRBPS.find(h => n.includes(norm(first(h)).trim())) ? { hrbp: HRBPS.find(h => n.includes(norm(first(h)).trim())) } : null); }
const nP = (n, one = "person", many = "people") => `${n} ${n === 1 ? one : many}`;
const qEnd = m => fmtD(addD(m === 6 ? 180 : 90));
function goalCands(ppl, horizon) {
  const six = horizon === 6, G = [];
  const hipoR = ppl.filter(p => isHipo(p) && isAtRisk(p)), noGrow = ppl.filter(p => p.crit && !p.growth), noSucc = ppl.filter(p => p.crit && !covered(p)), crit = ppl.filter(p => p.crit);
  const load = ppl.filter(p => p.over >= 3), noLeave = ppl.filter(p => p.leave > 180), norec = ppl.filter(p => p.recog > 180 && !isLopo(p)), lopo = ppl.filter(isLopo), drop = ppl.filter(p => prev(p) - cur(p) >= 1);
  const nj = ppl.filter(p => p.ramp === "behind" || p.connected === false), st = HAS.prev ? ppl.filter(stuck3) : [], risk = ppl.filter(p => isAtRisk(p)), under = ppl.filter(p => cur(p) >= 4 && p.compa < .92);
  if (hipoR.length) G.push({ w: 9 + hipoR.length, t: six ? "Keep every HiPo" : "Stay conversations with my HiPos", m: six ? `Zero regretted HiPo exits by ${qEnd(6)}; every HiPo has a promotion or pay case reviewed in the next cycle` : `A stay conversation with ${hipoR.length === 1 ? "the HiPo" : `each of the ${hipoR.length} HiPos`} on High or Medium flight risk by ${fmtD(addD(30))}`, why: `${hipoR.length === 1 ? "1 HiPo shows" : hipoR.length + " HiPos show"} leaving signals`, people: hipoR });
  if (noGrow.length) G.push({ w: 8 + noGrow.length, t: "A growth plan for every critical person", m: six ? `100% of ${crit.length} critical people with a growth plan reviewed twice by ${qEnd(6)}` : `Log ${noGrow.length === 1 ? "a growth plan for the 1 critical person" : `growth plans for the ${noGrow.length} critical people`} without one by ${qEnd(3)}`, why: `${noGrow.length} of ${crit.length} critical people have no growth plan`, people: noGrow });
  if (noSucc.length) G.push({ w: 6 + noSucc.length, t: "Succession cover for critical roles", m: six ? `Succession cover from ${pct(crit.length - noSucc.length, crit.length)}% to 80%+ by ${qEnd(6)}` : `Name a ready-in-1-year successor for ${noSucc.length} critical roles by ${qEnd(3)}`, why: `${noSucc.length} critical roles have no ready successor`, people: noSucc });
  if (load.length + noLeave.length) G.push({ w: 6 + load.length + noLeave.length, t: "Sustainable workload", m: six ? `No one above 3 weeks of after-hours work for 6 months running; everyone takes at least 5 days of leave by ${qEnd(6)}` : `${load.length ? `Bring ${load.length} ${load.length === 1 ? "person" : "people"} under 3 weeks of after-hours work; ` : ""}${noLeave.length} ${noLeave.length === 1 ? "person books" : "people book"} leave this quarter`, why: `${load.length} overloaded · ${noLeave.length} with no leave in 6 months`, people: [...new Set([...load, ...noLeave])] });
  if (norec.length) G.push({ w: 4 + norec.length, t: "A recognition rhythm", m: six ? `Everyone recognised at least once a quarter; 2+ recognitions a month across the team` : `Recognise each of the ${norec.length} people not recognised in 6 months by ${fmtD(addD(45))}`, why: `${norec.length} good performers not recognised in 6 months`, people: norec });
  if (lopo.length + drop.length) G.push({ w: 4 + lopo.length * 2 + drop.length, t: "Performance clarity", m: six ? `Every low performer has moved off E2P or has a clear exit decision by ${qEnd(6)}` : `Agree a coaching or E2P plan with ${nP(lopo.length, "low performer", "low performers")} within 30 days${drop.length ? `; check-ins with ${nP(drop.length)} whose rating dropped` : ""}`, why: `${lopo.length} rated under 2.5${HAS.prev ? ` · ${drop.length} rating drops` : ""}`, people: [...new Set([...lopo, ...drop])] });
  if (nj.length) G.push({ w: 5 + nj.length, t: "Strong starts for new joiners", m: `Every joiner connected and on ramp by day 60; buddy assigned in week 1`, why: `${nP(nj.length, "joiner", "joiners")} behind ramp or not connected`, people: nj });
  if (st.length) G.push({ w: 3 + st.length, t: "Unstick the plateau", m: six ? `Half of the people rated 3 for three cycles move to 4 or take on a stretch project` : `A development conversation and one stretch task for ${st.length} people rated 3 for three cycles`, why: `${st.length} people stuck at 3 (early sign of quiet quitting)`, people: st });
  if (under.length) G.push({ w: 3 + under.length, t: "Fair pay for top performers", m: `Pay cases for ${under.length} people rated 4+ and paid under 92% of band in the next cycle`, why: `${under.length} top performers below band`, people: under });
  if (six && risk.length) G.push({ w: 5 + risk.length, t: "Lower flight risk", m: `People on High or Medium from ${risk.length} to ${Math.max(0, Math.floor(risk.length / 2))} by ${qEnd(6)}`, why: `${risk.length} people on High or Medium today`, people: risk });
  return G.sort((a, b) => b.w - a.w);
}
const goalHTML = (gs, n = 4) => `<div class="goals">${gs.slice(0, n).map((g, i) => `<div class="goal"><span class="gn">${String.fromCharCode(65 + i)}</span><div><b>${esc(g.t)}</b><p class="sm"><span class="faint">Measure:</span> ${esc(g.m)}</p><p class="xs muted"><span class="faint">Why, from your data:</span> ${esc(g.why)}${g.people.length ? " · " + plinks(g.people, 4) : ""}</p></div></div>`).join("")}</div>`;
const itemsHTML = items => `<div class="goals">${items.map(it => `<div class="goal"><span class="gn ${it.tone || ""}">${it.ic || "•"}</span><div><b>${it.t}</b>${it.s ? `<p class="sm">${it.s}</p>` : ""}${it.people && it.people.length ? `<p class="xs muted">${plinks(it.people, 5)}</p>` : ""}</div></div>`).join("")}</div>`;
function answer(q, role) {
  const l = q.toLowerCase(), route = role === "cxo" ? "cxo" : role === "mgr" ? "mgr" : "hrbp", { ppl, bx } = scopeFor(route), R = insightsFor(role, ppl, bx), who = role === "cxo" ? cxoName() : role === "mgr" ? mgrName() : hrbpName();
  const sev = x => ({ r: 0, a: 1, b: 2, g: 3 })[x.tone];
  const bad = [...R.now, ...R.wrong].filter(x => x.tone !== "g" && !x.nd).sort((a, b) => sev(a) - sev(b) || (R.now.includes(b) - R.now.includes(a)));
  const ppl_ = x => x.kind === "people" ? x.people : x.kind === "boxes" ? x.boxes.flatMap(b => boxStats(b).high.concat(boxStats(b).watch)).slice(0, 6) : [];
  const six = /6|six|half|h1|h2/.test(l);
  // goal for a named person
  const tq = /goal/.test(l) ? personInQ(q) : null;
  if (/goal/.test(l) && (tq || /assign/.test(l))) {
    const t = tq;
    if (t && t.hrbp || (t && HRBPS.includes(t.name))) { const h = t.hrbp || t.name, hb = boxesOfHrbp(h), L = LOGS.filter(x => x.hrbp === h), cl = L.filter(x => tstat(x) !== "open"), ot = pct(cl.filter(x => tstat(x) === "ontime").length, cl.length), od = L.filter(x => tstat(x) === "overdue");
      return { lead: `<b>${esc(h)}</b> is an HRBP for ${hb.map(b => b.n).join(", ")}. Three goal options based on that portfolio:`, html: itemsHTML([
        { ic: "A", t: "Touchpoints on time", s: `${known(ot) ? `On-time from ${ot}% to 95%` : "Log every touchpoint and keep 95% on time"} by ${qEnd(3)}; ${od.length ? `clear the ${od.length} overdue touchpoints in 2 weeks` : "keep zero touchpoints overdue"}.` },
        { ic: "B", t: "Retain critical talent in the portfolio", s: `Stay conversations for everyone critical on High or Medium (${PEOPLE.filter(p => hb.some(b => b.id === p.box) && p.crit && isAtRisk(p)).length} people) within 30 days; zero regretted exits this quarter.`, people: PEOPLE.filter(p => hb.some(b => b.id === p.box) && p.crit && isAtRisk(p)) },
        { ic: "C", t: "Manager coaching", s: `A coaching plan with each box owner whose box has low psychological safety or manager-cited exits (${hb.filter(b => PSYCH[b.id] < 55 || EXIT_MGR(b.id)).map(b => b.owner).join(", ") || "none today"}).` }]) }; }
    if (!t) return { lead: "Which manager do you mean? You can ask about any of these:", html: `<p class="sm">${plinks(PEOPLE.filter(p => reportsOf(p.name).length && !isTop(p)), 12)}</p>` };
    const team = treeOf(t.name), b = boxOf(t.box), gs = goalCands(team.length ? team : [t], six ? 6 : 3), extra = [];
    if (boxRag(b) === "r") extra.push({ w: 99, t: `Margin recovery for ${b.n}`, m: `Box health back to amber or green by ${qEnd(6)}`, why: `${b.n} is red`, people: [] });
    if (b.compa < S.cfg.th.compaLow) extra.push({ w: 20, t: `Bring ${b.n} pay closer to market`, m: `Pay vs. band from ${Math.round(b.compa * 100)}% to 95% for critical roles in the next cycle`, why: "Box paid below market", people: team.filter(p => p.crit) });
    const all = [...extra, ...gs].sort((a, b) => b.w - a.w).map(g => ({ ...g, t: g.t.replace(/\bmy\b/, "their") }));
    return { lead: `Goal options for <b>${plink(t)}</b> (${esc(t.title)}${t.stub || t.title.includes(b.n) ? "" : ", " + esc(b.n)}, ${team.length} people), from their team's data. Pick one or two:`, html: goalHTML(all, 3) + `<p class="xs faint" style="margin-top:8px">Goals stay people-focused; business outcomes are already in employee goals and ratings.</p>` };
  }
  if (/goal/.test(l)) { const gs = role === "cxo" ? goalCands(ppl, 6) : goalCands(ppl, six ? 6 : 3);
    const span = role === "cxo" ? "this half" : six ? "the next 6 months" : "this quarter";
    return { lead: `Suggested people goals for ${span}, based on what is ${R.now.filter(x => x.tone !== "g").length ? "needing you now and slipping" : "slipping"} in ${role === "hrbp" ? "your portfolio" : "your team"}:`, html: goalHTML(gs, 4) }; }
  if (/1:1|one.on.one|prepare/.test(l)) { const x = [...ppl].filter(p => p.name !== who).sort((a, b) => ({ r: 0, a: 1, g: 2 })[ragOf(a)] - ({ r: 0, a: 1, g: 2 })[ragOf(b)]).slice(0, 5);
    return { lead: "Talking points for your next five 1:1s, most important first:", html: itemsHTML(x.map(p => { const s = signalsOf(p)[0]; return { ic: "💬", tone: ragOf(p), t: plink(p), s: s ? `Open with: ${esc(s.d.toLowerCase())}. Ask what would help.` : cur(p) >= 4 ? "Thank them for specific work; ask what they want to learn next." : "Check in on goals and blockers." }; })) }; }
  if (/box/.test(l) && /attention|first|worst/.test(l)) { const x = [...bx].sort((a, b) => ({ r: 0, a: 1, g: 2, n: 2 })[boxRag(a)] - ({ r: 0, a: 1, g: 2, n: 2 })[boxRag(b)] || boxStats(b).high.length - boxStats(a).high.length || boxStats(b).watch.length - boxStats(a).watch.length).slice(0, 3); if (!x.length) return { lead: "No boxes in this view." };
    return { lead: `<b>${esc(x[0].n)}</b> needs your attention first.`, html: itemsHTML(x.map((b, i) => { const s = boxStats(b); return { ic: i + 1, tone: s.rag, t: `${esc(b.n)} · box owner ${plink(P_(b.owner))}`, s: `${known(b.margin) ? `Margin ${b.margin}% · ` : ""}${s.high.length} High and ${s.watch.length} Medium flight risk · average rating ${rt(s.perf)}`, people: [...s.high, ...s.watch] }; })) }; }
  if (/immediate|first|right now|today|this week/.test(l) && !/intervention|touchpoint/.test(l)) {
    if (!bad.length) return { lead: "Nothing is red or amber right now. Keep the current rhythm." };
    return { lead: "Your most urgent actions, in order:", html: itemsHTML(bad.slice(0, 3).map((x, i) => ({ ic: i + 1, tone: x.tone, t: `${esc(x.title)} · ${esc(x.val)}`, s: `${esc(x.why)}. <b>Do:</b> ${esc((x.acts || ["Review the list"])[0])}.`, people: ppl_(x) }))) }; }
  if (/concern|worr|biggest risk|most/.test(l)) { const x = bad[0]; if (!x) return { lead: "Nothing is red right now. Keep the current rhythm." };
    return { lead: `<b>${esc(x.title)} (${esc(x.val)})</b> should concern you most.`, html: `<div class="analysis">${x.analysis.map(a => `<p class="sm">${a}</p>`).join("")}</div>` + (ppl_(x).length ? `<p class="sm" style="margin-top:8px">People: ${plinks(ppl_(x), 8)}</p>` : "") }; }
  if (/high|low|good|bad|strength/.test(l) && /high|low|strength|well/.test(l)) {
    return { lead: "Your highs and lows right now:", html: `<div class="grid g2"><div><div class="sec-t" style="color:var(--g)">Highs</div>${itemsHTML(R.right.filter(x => !x.nd && (x.tone === "g" || x.tone === "b")).slice(0, 3).map(x => ({ ic: "↑", tone: "g", t: `${esc(x.title)} · ${esc(x.val)}`, s: esc(x.why) })))}</div><div><div class="sec-t" style="color:var(--r)">Lows</div>${itemsHTML(bad.slice(0, 3).map(x => ({ ic: "↓", tone: x.tone, t: `${esc(x.title)} · ${esc(x.val)}`, s: esc(x.why), people: ppl_(x) })))}</div></div>` }; }
  if (/recogni|thank|appreciat/.test(l) && !HAS.recog) { const x = ppl.filter(p => cur(p) >= S.cfg.nine.perfHi).sort((a, b) => cur(b) - cur(a)).slice(0, 5); return { lead: "Praise data isn't connected yet, so I can't tell who was recognised recently. These are the highest rated people in this view:", html: itemsHTML(x.map(p => ({ ic: "★", tone: "g", t: plink(p), s: `Rated ${rt(cur(p))}${p.crit ? " · critical role" : ""}` }))) }; }
  if (/recogni|thank|appreciat/.test(l)) { const x = ppl.filter(p => p.recog > 120 && cur(p) >= 3).sort((a, b) => cur(b) - cur(a) || b.recog - a.recog).slice(0, 5);
    return { lead: `${nP(x.length)} to recognise this month (good work, not recognised recently):`, html: itemsHTML(x.map(p => ({ ic: "★", tone: "g", t: plink(p), s: `Rated ${rt(cur(p))} · last recognised ${Math.round(p.recog / 30)} months ago${p.crit ? " · critical role" : ""}` }))) }; }
  if (/leav|flight|quit(?!ter)|resign|attrition|losing/.test(l) && !/quiet/.test(l)) {
    if (role === "cxo" && /losing|attrition|where/.test(l)) { const ids = new Set(bx.map(b => b.id)), ex = EXITS.filter(e => ids.has(e.box)), th = {}; ex.forEach(e => th[e.theme] = (th[e.theme] || 0) + 1);
      return { lead: `${ex.length} exits in 12 months, ${ex.filter(e => e.tenM < 12).length} of them within the first year.${ex.length ? "" : " No exits are recorded in the database."}`, html: itemsHTML(Object.entries(th).sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ ic: n, tone: n > 2 ? "r" : "a", t: esc(t), s: ex.filter(e => e.theme === t).map(e => `${esc(e.name)} (${esc(boxOf(e.box).n)})`).join(", ") }))) }; }
    const x = ppl.filter(p => isAtRisk(p)).sort((a, b) => riskOf(b) - riskOf(a)).slice(0, 6);
    return { lead: `${nP(ppl.filter(p => flight(p) === "High").length)} on High and ${ppl.filter(p => flight(p) === "Medium").length} on Medium. The top names and why:`, html: itemsHTML(x.map(p => ({ ic: "!", tone: toneOfFlight(flight(p)), t: `${plink(p)} · ${flight(p)}`, s: whyOf(p).out.map(s => esc(s.d)).slice(0, 3).join(" · ") }))) }; }
  if (/quiet|disengag|plateau/.test(l) && !HAS.prev && !HAS.recog) return { lead: "I can't answer this yet. Spotting quiet quitting needs earlier rating cycles and praise data, and neither is connected." };
  if (/quiet|disengag|plateau/.test(l)) { const x = ppl.filter(p => combosOf(p).some(c => /Plateau|Quiet exit/.test(c.means)) || stuck3(p) || (role === "hrbp" && p.incDl) || (cur(p) === 3 && p.recog > 180));
    if (!x.length) return { lead: "No one shows a quiet-quitting pattern right now (rating stuck at 3, no learning or initiatives, not recognised for 6 months). Keep recognising good work; it is the cheapest prevention." };
    return { lead: `${x.length === 1 ? "1 person shows" : x.length + " people show"} quiet-quitting or quiet-exit patterns (rating stuck at 3, no learning or initiatives, not recognised${role === "hrbp" ? ", off-cycle increment letter downloads" : ""}):`, html: itemsHTML(x.slice(0, 6).map(p => ({ ic: "~", tone: "a", t: plink(p), s: (combosOf(p).map(c => esc(COMBO_SHORT(c))).join(" · ") || "Rated 3 for three cycles · not recognised recently") + ". <b>Do:</b> a development conversation, not a performance one." }))) }; }
  if (/ready|bigger role|promot/.test(l)) { const x = ppl.filter(isHipo).sort((a, b) => b.now - a.now);
    return { lead: `${nP(x.length)} to consider for a bigger role (HiPos: ${HIPO_RULE()}):`, html: itemsHTML(x.slice(0, 6).map(p => ({ ic: "↗", tone: "g", t: plink(p), s: `Rated ${rt(p.now)}${known(p.promoM) ? ` · ${p.promoM} months since promotion` : ""}${p.succ && READY[p.succ] ? ` · ${READY[p.succ].toLowerCase()}` : ""} · flight risk ${flight(p)}` }))) }; }
  if (/supernova/.test(l)) { const x = ppl.filter(supernova); return { lead: `${nP(x.length)} in the ${esc(segName("HH"))} box (${lc1(segRule("HH"))})${x.length ? ":" : "."}`, html: itemsHTML(x.slice(0, 8).map(p => ({ ic: "★", t: plink(p), s: `Rated ${rt(cur(p))} · potential ${rt(p.potN)} · flight risk ${flight(p)}` }))) }; }
  if (/hipo/.test(l)) { const x = ppl.filter(isHipo).sort((a, b) => b.now - a.now); return { lead: `${x.length} HiPo${x.length === 1 ? "" : "s"} in this view (${HIPO_RULE()})${x.length ? ":" : "."}`, html: itemsHTML(x.slice(0, 8).map(p => ({ ic: "★", tone: "g", t: plink(p), s: `Rated ${rt(p.now)} · flight risk ${flight(p)}` }))) }; }
  if (/paid|pay|fair/.test(l) && !HAS.compa) return { lead: "I can't answer this yet: pay vs. band isn't connected, so I won't guess." };
  if (/paid|pay|fair/.test(l)) { const x = ppl.filter(p => p.crit && p.compa < .92), lb = bx.filter(b => b.compa < S.cfg.th.compaLow);
    return { lead: `${x.length} critical people are paid under 92% of band; ${lb.length} boxes sit below market.`, html: itemsHTML([...lb.map(b => ({ ic: "₹", tone: "a", t: `${esc(b.n)} at ${Math.round(b.compa * 100)}% of market`, s: `${boxStats(b).high.length} High flight risk in this box` })), ...x.slice(0, 5).map(p => ({ ic: "!", tone: "r", t: plink(p), s: `Pay ${Math.round(p.compa * 100)}% of band · rated ${cur(p)} · flight risk ${flight(p)}` }))]) }; }
  if (/manager|coach|support/.test(l)) { const ms = [...new Set(ppl.map(p => p.mgr))].map(P_).filter(m => m && ppl.includes(m) || (m && bx.some(b => b.owner === m.name))).filter(Boolean).map(m => { const t = reportsOf(m.name), b = bx.find(x => x.owner === m.name);
      return { m, sc: t.filter(p => isAtRisk(p)).length * 2 + (b ? EXIT_MGR(b.id) * 3 + (PSYCH[b.id] < 55 ? 3 : 0) : 0) + t.filter(p => prev(p) - cur(p) >= 1).length, t, b }; }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 4);
    return { lead: ms.length ? `${ms.length} managers would benefit from support or coaching:` : "No manager stands out right now.", html: itemsHTML(ms.map(x => ({ ic: "◎", tone: x.sc >= 6 ? "r" : "a", t: plink(x.m), s: `${nP(x.t.filter(p => isAtRisk(p)).length, "reportee", "reportees")} at flight risk${x.b ? `${EXIT_MGR(x.b.id) ? ` · ${EXIT_MGR(x.b.id)} exits citing the manager` : ""}${known(PSYCH[x.b.id]) ? ` · psychological safety ${PSYCH[x.b.id]}%` : ""}` : ""}` }))) }; }
  if (/intervention|queue/.test(l)) { const Q = queueItems(ppl, bx, who).slice(0, 5);
    return { lead: "Run these first, ranked by impact:", html: itemsHTML(Q.map((x, i) => ({ ic: i + 1, tone: "r", t: esc(x.t), s: esc(x.s || x.why || ""), people: x.p ? [x.p] : [] }))) }; }
  if (/touchpoint|overdue|sla/.test(l)) { const L = LOGS.filter(x => x.hrbp === who && tstat(x) === "overdue"); if (!LOGS.length) return { lead: "No touchpoints are logged yet, so nothing can be overdue." };
    return { lead: `${L.length} touchpoints are overdue for ${esc(who)}:`, html: itemsHTML(L.slice(0, 8).map(x => { const t = TP.find(y => y.id === x.tp); return { ic: "⏱", tone: t.c === "C" ? "r" : "a", t: `${esc(t.n)} · ${x.conf ? "Confidential case" : esc(x.emp)}`, s: `Due ${fmtD(addD(tdue(x)))} · ${CRIT[t.c]} · escalate to ${esc(t.esc)}` }; })) }; }
  if (/stage|lifecycle/.test(l)) { const st = STAGES.map(([id, n]) => ({ n, ...stageInfo(id, ppl, bx) })).filter(s => !s.nd).sort((a, b) => ({ r: 0, a: 1, g: 2, n: 3 })[a.rag] - ({ r: 0, a: 1, g: 2, n: 3 })[b.rag]);
    return { lead: `<b>${esc(st[0].n)}</b> is the weakest stage among those with data.`, html: itemsHTML(st.slice(0, 3).map(s => ({ ic: s.rag === "r" ? "!" : "~", tone: s.rag, t: esc(s.n), s: s.wrong.map(w => `${esc(w.t)} (${w.n})`).join(" · ") || "On track" }))) }; }
  if (/success/.test(l)) { const x = ppl.filter(p => p.crit);
    return { lead: `${x.filter(covered).length} of ${x.length} critical roles have a ready successor.`, html: itemsHTML(x.slice(0, 8).map(p => ({ ic: covered(p) ? "✓" : "!", tone: covered(p) ? "g" : "r", t: plink(p), s: covered(p) ? `${READY[p.succ]}` : "No ready successor" }))) }; }
  return null;
}
function ask(q) {
  const role = dashRole(), a = answer(q, role);
  if (!a) { const l = q.toLowerCase(), e = S.backlog.find(b => b.q.toLowerCase() === l); if (e) e.n++; else S.backlog.unshift({ q, role: ROLE().label, n: 1, why: "Not in the data yet", st: "New" }); persist(); }
  S.chat.push({ q, role }); S.drawer = { type: "ask" }; render();
  setTimeout(() => { const c = document.querySelector(".drawer .db"); if (c) c.scrollTop = c.scrollHeight; }, 30);
}
function askDrawerBody() {
  const role = dashRole(), RN = { cxo: "CXO", mgr: "Manager", hrbp: "HRBP" }[role];
  return `<div class="askhero">${diya("type", 84)}<p class="sm">Answers come from the ${RN} view of your live data. Click any name to open their page.</p></div>
    <div class="sec-t">Questions a ${RN} can ask</div><div class="sugg">${QBANK[role].map(q => `<button class="fchip" ${on(() => ask(q))}>${esc(q)}</button>`).join("")}</div>
    <div class="chat2">${S.chat.map(m => { const a = answer(m.q, m.role); return `<div class="u">${esc(m.q)}</div><div class="b">${a ? `<p class="sm">${a.lead}</p>${a.html || ""}` : `I can't answer that from the data yet, so I won't guess. <b>Logged</b> for the product team.`}</div>`; }).join("")}</div>`;
}

/* ================= insights, contextual analysis, risk patterns, rating pills, smart tables ================= */
const TONE_PR = { r: "P0", a: "P1", b: "P2", g: "P2" };
const prOrd = x => ({ P0: 0, P1: 1, P2: 2 })[x.pr || TONE_PR[x.tone]] ?? 2;
const FRL = f => f; // High / Medium / Low
const tagChips = p => `${isHipo(p) ? `<span class="tag hipo" title="HiPo: ${HIPO_RULE()}. Rated ${rt(p.now)}">HiPo</span>` : ""}${p.crit ? `<span class="tag crit" title="${esc(critWhy(p))}">Critical</span>` : critSuggest(p) ? `<span class="tag crit sugg" title="${esc(critWhy(p))}">Critical · Suggested by criteria</span>` : ""}`;
const ownerOf = p => boxOf(p.box).owner;

/* ---------- rating pills: annual ratings, H1/H2 only for the current cycle ---------- */
function rpills(p) {
  const h = p.hist || [], d = known(prev(p)) ? cur(p) - prev(p) : NaN;
  return `<span class="rp" title="H2 rating and annual rating">${h.map(x => `<i class="rv ${rcls(x.r)} ${x.ann ? "ann" : ""}" title="${x.cy}: ${x.r} · ${rateN(x.r)}">${rt(x.r)}</i>`).join("") || `<span class="faint">Not rated</span>`}${known(d) ? `<b class="${d > 0 ? "up" : d < 0 ? "dn" : "fl"}">${d > 0 ? "▲" : d < 0 ? "▼" : "▬"}</b>` : ""}</span>`;
}
/* ---------- person chip in org views ---------- */
function pdot(p, i = 0, act = profile, on_ = false) {
  const sn = supernova(p), fr = flight(p), ini = p.name.split(" ").map(w => w[0]).slice(0, 2).join("");
  return `<span role="button" tabindex="0" class="pdot ${fr === "High" ? "rr" : fr === "Medium" ? "ra" : ""} ${p.crit || isHipo(p) || sn ? "star" : ""} ${sn ? "nova" : ""} ${on_ ? "sel" : ""} ${S._anim ? "drop" : ""}" style="animation-delay:${i * 70}ms" title="${esc(p.name)} · ${esc(p.level)} ${esc(p.title)} · flight risk ${fr}${sn ? " · " + esc(segName("HH")) : ""}${isHipo(p) ? " · HiPo" : ""}${p.crit ? " · critical" : ""}" aria-label="${esc(p.name)}${sn ? ", " + esc(segName("HH")) : ""}" ${on(() => act(p))}>${esc(ini)}</span>`;
}
const ORG_LEGEND = () => `<div class="legend top"><span><i class="ring" style="border-color:transparent;background:#fff;box-shadow:0 0 0 1px #d9def0"></i>Each circle is one person (initials)</span><span><i class="ring" style="border-color:#EF8E8E"></i>High flight risk</span><span><i class="ring" style="border-color:#F2BE6B"></i>Medium</span><span title="HiPo: ${HIPO_RULE()}"><i class="dotstar"></i>Critical or HiPo (rated ${rt(S.cfg.th.hipo)}+)</span><span title="${esc(segRule("HH"))}"><i class="dotstar nova"></i>${esc(segName("HH"))}</span></div>`;
const ORG_BOXKEY = () => !HAS.margin ? "" : `<span class="xs faint" style="display:block;margin:-6px 0 8px">Box tile tint = box health: red if margin is under 12% or revenue under ₹30 L per head, amber if margin is 12–20%</span>`;

/* ---------- organisation view ---------- */
function orgView(ppl, bx, views = ["box", "crit", "flight"], opts = {}) {
  const v = views.includes(S.orgView) ? S.orgView : views[0];
  const right = seg(ORG_VIEWS.filter(x => views.includes(x[0])), v, k => { S.orgView = k; });
  let body = "";
  if (v === "box") {
    const cx = [...new Set(bx.map(b => b.cxo))];
    body = `<div class="bxgrid">${cx.map(c => `<div class="bxcol"><span class="bxhd">${esc(c)} · ${esc(CXOS.find(x => x.n === c)?.fn || "")}</span>${bx.filter(b => b.cxo === c).map(b => { const s = boxStats(b);
      return `<div class="bxt r-${s.rag}" ${clk(() => openBox(b))} ${boxTip(b)}>
        <div class="bxt-h"><b>${esc(b.n)}</b>${known(b.rank) ? `<span class="rk">#${b.rank}</span>` : ""}</div><span class="xs faint">Owner ${esc(b.owner)} · ${s.hc}${known(b.target) ? "/" + b.target : s.hc === 1 ? " person" : " people"}</span>${dots(s.m, 10)}</div>`; }).join("")}</div>`).join("")}</div>`;
  }
  if (v === "nine") {
    const rows = [["H", "High potential"], ["M", "Medium"], ["L", "Low"]], cols = [["L", "Low perf."], ["M", "Solid"], ["H", "High perf."]], out = ppl.filter(p => segKey(p) === "NA");
    body = `<div class="nine"><span></span>${cols.map(c => `<span class="hh">${c[1]}</span>`).join("")}${rows.map(([pt, pl]) => `<span class="rl">${pl}</span>${cols.map(([pf]) => { const k = pf + pt, g = ppl.filter(p => segKey(p) === k), nm = segName(k), top = ["HH", "HM", "MH"].includes(k), bad = k[0] === "L";
      return `<div class="cell ${top ? "c-top" : bad ? "c-watch" : "c-mid"}" ${clk(() => drill(nm, "9-box", g))} ${listTip(nm, g.length ? `${g.length} ${g.length === 1 ? "person" : "people"} · ${pct(g.length, ppl.length)}% of ${ppl.length}${segRule(k) ? " · " + segRule(k) : ""}` : segRule(k) || "Nobody in this cell", g)}><span>${esc(nm)}</span>${segRule(k) ? `<small class="srule">${esc(segRule(k))}</small>` : ""}<b>${num(g.length)}</b>${dots(g, 8)}</div>`; }).join("")}`).join("")}<span></span><span class="axis" style="grid-column:span 3">Performance → (criteria in Admin)</span></div>${out.length ? `<button class="link" ${on(() => drill("Not placed in the 9-box", "9-box", out))}>${out.length} of ${ppl.length} not placed: no performance or potential rating yet</button>` : ""}`;
  }
  if (v === "crit") {
    const hi = isHipo;
    const Q = { pg: ["Protect & grow", "High criticality · high impact", p => p.crit && hi(p), "Retention plan, stretch roles, successor depth"], fb: ["Fix or build bench", "High criticality · lower impact", p => p.crit && !hi(p), "Coach the incumbent and build a successor"], rl: ["Recognise & leverage", "Lower criticality · high impact", p => !p.crit && hi(p), "Recognise, mobility, mentoring roles"], mt: ["Maintain", "Lower criticality · lower impact", p => !p.crit && !hi(p), "Regular cadence and development"] };
    const q = k => { const [n, a, f] = Q[k], g = ppl.filter(f);
      return `<div class="quad ${k}" ${clk(() => drill(n, "Criticality · " + a, g))} ${listTip(n, `${g.length} ${g.length === 1 ? "person" : "people"} · ${a.toLowerCase()}`, g)}><div class="qh"><b class="sm">${n}</b><span class="ct">${num(g.length)}</span></div><span class="xs muted">${a}</span>${dots(g, opts.compact ? 9 : 14)}</div>`; };
    body = `<div class="crit"><div class="axis-y">CRITICALITY →</div>${q("fb")}${q("pg")}${q("mt")}${q("rl")}<div class="axis-x"><span>Lower impact</span><span>Higher impact</span></div></div>`;
  }
  if (v === "bve") body = `<h4 class="bveh">Box vs. Employee Performance</h4>${opts.bve ? opts.bve() : ""}`;
  if (v === "flight") {
    const f0 = p => opts.critOnly ? (p.crit || isHipo(p)) : true;
    body = `${opts.critOnly ? `<p class="xs faint" style="margin-bottom:6px">Critical and HiPo people only</p>` : ""}<div class="fmap"><div class="frow fh"><span>Box</span><span>High</span><span>Medium</span><span>% High</span></div>${bx.map(b => { const m = membersOf(b.id).filter(p => ppl.includes(p) && f0(p)), h = m.filter(p => flight(p) === "High"), md = m.filter(p => flight(p) === "Medium");
      return `<div class="frow" ${listTip(b.n, `${h.length} High · ${md.length} Medium of ${m.length}${opts.critOnly ? " critical or HiPo" : ""} people`, h.concat(md).length ? h.concat(md) : m)}><span class="fn">${esc(b.n)}</span><span class="fd" ${clk(() => drill(b.n + " · High flight risk", "Flight risk", h))}>${h.map((p, i) => pdot(p, i)).join("") || `<span class="faint xs">–</span>`}</span><span class="fd" ${clk(() => drill(b.n + " · Medium flight risk", "Flight risk", md))}>${md.map((p, i) => pdot(p, h.length + i)).join("") || `<span class="faint xs">–</span>`}</span><b>${pct(h.length, m.length)}%</b></div>`; }).join("")}</div>`;
  }
  return { right, body: (v === "bve" ? "" : ORG_LEGEND()) + (v === "box" ? ORG_BOXKEY() : "") + body };
}

/* ---------- contextual analysis ---------- */
const CAUSE = {
  "Leave not taken in 6 months": ["no leave for six months or more", "Sustained delivery pressure; people are not stepping away.", "Agree leave dates in the next 1:1s and cover the work for that week."],
  "After-hours overload for 3+ weeks": ["after-hours work three weeks running", "Load is concentrated on a few people; work is not spread across the box.", "Rebalance this sprint; move one deliverable to another person or push a deadline."],
  "Rating trend: drop of 1+": ["a rating drop this cycle", "A change in role, manager or load usually sits behind a one-step drop.", "Hold a no-blame check-in on what changed; agree support before the mid-cycle check-in."],
  "HiPo: no promotion in 24 months or underpaid": ["a long gap since promotion or pay under 90% of band", "Growth and pay have not kept pace with performance.", "Prepare a promotion or pay case for the next cycle and tell the person the timeline."],
  "Manager changed recently": ["a manager change in the last 90 days", "The relationship with the new manager has not settled.", "A three-way connect with the new manager and the HRBP within two weeks."],
  "Rating stuck at 3 for 3+ cycles": ["a rating stuck at 3", "No stretch work or learning; the role has stopped growing.", "Give one visible stretch outcome and a learning goal this cycle."],
  "Off-cycle increment letter download": ["an off-cycle increment-letter download", "Usually an outside offer in progress.", "Stay conversation within a week; never mention the download."],
  "Internal application declined": ["a declined internal application", "Ambition without a path.", "A growth conversation on the next opening; do not tell the manager without consent."],
  "Not recognised in 6 months": ["no recognition for six months", "Good work going unnoticed.", "Recognise something specific this week."],
  "New joiner behind ramp or not connected by day 60": ["a slow start in the first 60 days", "The first 90 days were not structured enough.", "Buddy check, reset the 90-day plan and a manager connect this week."],
};
const sigCount = list => { const c = {}; list.forEach(p => [...FLIGHT, ...OTHER].forEach(([n, f]) => { if (f(p) && (!HRBP_ONLY.has(n) || dashRole() === "hrbp")) c[n] = (c[n] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
function ctxPeople(list, o = {}) {
  if (!list.length) return [`<b>Pattern.</b> Nobody in this scope right now.`, `<b>What would keep it that way.</b> ${o.keep || "Keep the current rhythm of check-ins and recognition."}`];
  const [bxn, n] = fnOf(list), sc = sigCount(list), s1 = sc[0], s2 = sc[1], cp = avg(list.map(p => p.compa)) * 100, pm = Math.round(avg(list.map(p => p.promoM))), dr = topDriver(list), mgrs = [...new Set(list.map(p => p.mgr))];
  const c1 = s1 && CAUSE[s1[0]], hi = list.filter(p => flight(p) === "High");
  const pat = `${list.length} ${list.length === 1 ? "person" : "people"}${n > 1 ? `, ${n} in ${bxn}` : ""}${mgrs.length <= 2 ? ` (reporting to ${mgrs.join(" and ")})` : ` across ${mgrs.length} managers`}.${s1 ? ` ${s1[1]} show ${c1 ? c1[0] : s1[0].toLowerCase()}` : ""}${s2 ? `; ${s2[1]} show ${CAUSE[s2[0]] ? CAUSE[s2[0]][0] : s2[0].toLowerCase()}` : ""}.${known(cp) ? ` Average pay ${Math.round(cp)}% of band.` : ""}${known(pm) ? ` ${pm} months since last promotion on average.` : ""}${avg(list.map(cur)) ? ` Average rating ${rt(avg(list.map(cur)))}, average risk score ${Math.round(avg(list.map(p => p.risk)))}.` : ""}`;
  const cause = o.cause || (c1 ? c1[1] : dr.length ? `Risk drivers on record: ${dr.slice(0, 3).map(([d, n]) => `${d} (${n})`).join(", ")}.` : cp < 92 ? "Pay sits below the band midpoint for this group." : "No single driver; look person by person.");
  const move = o.move || `${c1 ? c1[2] : "Start with a 1:1 for each person."} Start with ${(hi.length ? hi : list).slice(0, 3).map(p => p.name).join(", ")}.`;
  return [`<b>Pattern.</b> ${pat.replace(/\.\./g, ".")}`, `<b>Likely cause.</b> ${cause}`, `<b>What would move it.</b> ${move}`];
}
function ctxBoxes(list, o = {}) {
  if (!list.length) return [`<b>Pattern.</b> No box in this group right now.`];
  const over = list.filter(b => boxStats(b).hc > b.target), lowp = list.filter(b => b.compa < S.cfg.th.compaLow);
  return [`<b>Pattern.</b> ${list.map(b => `${b.n} (${known(b.margin) ? `margin ${b.margin}%, ₹${b.rev} L per head, ` : ""}${boxStats(b).hc} people, owner ${b.owner})`).slice(0, 4).join("; ")}.`,
    `<b>Likely cause.</b> ${o.cause || (over.length ? `${over.map(b => b.n).join(", ")} ${over.length === 1 ? "is" : "are"} above target headcount while revenue per head is low.` : lowp.length ? `Pay at ${lowp.map(b => `${Math.round(b.compa * 100)}%`).join(", ")} of band is pulling energy down.` : "Demand is up while headcount is at or below target.")}`,
    `<b>What would move it.</b> ${o.move || `Agree one lever per box with ${list.map(b => b.owner).slice(0, 3).join(", ")}: revenue plan, staffing to target, or moving people to boxes with open demand.`}`];
}

/* ---------- insights per Compass ---------- */
function insightsFor(role, ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), fns = new Set(bx.map(b => b.fn)), ex = EXITS.filter(e => ids.has(e.box)), names = new Set(ppl.map(p => p.name));
  const crit = ppl.filter(p => p.crit), hipo = ppl.filter(isHipo), R = { right: [], wrong: [], now: [] };
  const G = bx.filter(b => boxRag(b) === "g"), Rd = bx.filter(b => boxRag(b) === "r");
  const drop = ppl.filter(p => prev(p) - cur(p) >= 1), lopo = ppl.filter(isLopo), early = ex.filter(e => e.tenM < 12);
  const stress = ppl.filter(p => isAtRisk(p) && (p.over >= 3 || p.leave > 180 || p.health));
  const heavy = bx.filter(b => { const m = membersOf(b.id); return m.filter(p => p.over >= 3).length >= 3 || pct(m.filter(p => p.over >= 3).length, m.length) >= S.cfg.th.overloadBox; });
  const lowPay = bx.filter(b => b.compa < S.cfg.th.compaLow), noGrowth = crit.filter(p => !p.growth);
  const dense = crit.filter(p => cur(p) >= 4), cov = crit.filter(covered), hires = HIRES.filter(h => ids.has(h.box) || (role !== "mgr" && fns.has(h.fn)));
  const repeat = bx.filter(b => EXITS.filter(e => e.box === b.id).length >= 2), unhappy = ppl.filter(p => combosOf(p).some(c => c.n.startsWith("HiPo + no promotion")));
  const frAll = [...new Set([...crit, ...hipo])].filter(p => isAtRisk(p)), frHi = frAll.filter(p => flight(p) === "High");
  const stuck = STUCK.filter(w => ids.has(w.box) && (names.has(w.who) || role !== "mgr")), atl = ATL.filter(a => ids.has(a.box));
  const succI = I({ id: "succ", title: "Succession pipeline for critical roles", val: pct(cov.length, crit.length) + "%", tone: pct(cov.length, crit.length) >= 60 ? "g" : "a", why: `${cov.length} of ${crit.length} critical roles are covered now or within 1 year`, kind: "succ", roles: crit.filter(p => !isTop(p)), analysis: [`<b>Pattern.</b> ${crit.length - cov.length} critical roles have no successor ready within a year${crit.filter(p => !covered(p)).length ? `: ${crit.filter(p => !covered(p)).slice(0, 4).map(p => p.title.includes("Box owner") ? p.title : `${p.title} (${p.name})`).join(", ")}` : ""}.`, `<b>How it is counted.</b> Readiness comes from the leadership-readiness field on each critical person's record. Named successors are not recorded yet.`, `<b>What would move it.</b> Agree a readiness plan for each 2-year candidate and name a backup for roles with none.`] });
  const oldest = Math.max(0, ...hires.map(h => h.days)), held = [...hires].sort((a, b) => b.days - a.days)[0];
  const hireI = I({ id: "pipe", title: "Hiring pipeline", val: hires.length, unit: hires.length === 1 ? "open position" : "open positions", tone: "g", why: hires.length ? `Across ${new Set(hires.map(h => h.box)).size} teams · oldest open ${oldest} days` : "No open positions recorded", kind: "hire", hires, analysis: [`<b>Pattern.</b> ${hires.length} open positions${held ? `; the oldest is ${held.pos}, open for ${held.days} days` : ""}.`, `<b>What is missing.</b> Sourcing and interview stage are not in the database yet.`, `<b>What would move it.</b> Fill critical-box positions first; look internally before going outside for L4 and above.`] });

  if (role === "cxo") {
    R.right.push(I({ id: "boxok", title: "Boxes in good health", val: `${G.length}/${bx.length}`, tone: "g", why: `Green = margin 20%+ and revenue ₹30 L+ per head · ${G.map(b => b.n).slice(0, 3).join(", ") || "none yet"}`, kind: "boxes", boxes: G, analysis: ctxBoxes(G, { cause: `Margin ${avg(G.map(b => b.margin))}% on average, energy ${avg(G.map(b => b.energy))}, headcount at or near target.`, move: `Ask ${G.slice(0, 2).map(b => b.owner).join(" and ")} to share what works with the amber and red boxes; recognise the teams.` }) }));
    R.right.push(I({ id: "dense", title: "Talent density in critical roles", val: pct(dense.length, crit.length) + "%", tone: pct(dense.length, crit.length) >= 60 ? "g" : "a", why: `${dense.length} of ${crit.length} critical roles held by people rated 4 or higher`, kind: "people", people: dense, analysis: ctxPeople(dense, { cause: "Strong holders in critical roles; keep them stretched.", move: `Recognise and protect: check pay versus band for ${dense.filter(p => p.compa < .95).map(p => p.name).slice(0, 3).join(", ") || "each of them"}.` }) }));
    R.right.push(succI, hireI);
    R.wrong.push(I({ id: "redbox", title: "Red boxes", val: Rd.length, tone: Rd.length ? "r" : "g", why: Rd.length ? `${Rd.map(b => b.n).join(", ")} · margin under 12% or revenue under ₹30 L per head` : "None", kind: "boxes", boxes: Rd, analysis: ctxBoxes(Rd), acts: ["Margin recovery plan", "Staff to target", "Other"] }));
    R.wrong.push(I({ id: "repeat", title: "Repeat attrition in a box", val: repeat.length, tone: repeat.length ? "r" : "g", why: repeat.length ? repeat.map(b => `${b.n}: ${EXITS.filter(e => e.box === b.id).length} exits`).join(" · ") : "No box lost two people this year", kind: "boxes", boxes: repeat, analysis: ctxBoxes(repeat, { cause: `Exit themes: ${[...new Set(EXITS.filter(e => repeat.some(b => b.id === e.box)).map(e => e.theme))].join(", ") || "—"}.`, move: `Exit-theme review with ${repeat.map(b => b.owner).join(", ") || "the box owner"}; HRBP stay conversations with the rest of the box.` }) }));
    R.wrong.push(I({ id: "lopo", title: "Low performers", val: lopo.length, tone: lopo.length ? "a" : "g", why: `${CY.now} rating under 2.5`, kind: "people", people: lopo, analysis: ctxPeople(lopo, { move: "Clear improvement plan or E2P agreed with each manager within 30 days." }), acts: ["E2P plan", "Coach the manager", "Other"] }));
    R.wrong.push(I({ id: "stress", title: "Flight risk with stress", val: stress.length, tone: stress.length ? "a" : "g", why: "High or Medium flight risk plus heavy load, no leave or a wellbeing flag", kind: "people", people: stress, analysis: ctxPeople(stress) }));
    R.wrong.push(I({ id: "drop", title: "Rating drops of 1+", val: drop.length, tone: drop.length ? "a" : "g", why: `After the ${CYCLES[3]} Vriddhi cycle`, kind: "people", people: drop, analysis: ctxPeople(drop) }));
    R.wrong.push(I({ id: "early", title: "Early attrition", val: early.length, tone: early.length ? "r" : "g", why: "Left within 12 months of joining", kind: "exits", exits: early, analysis: [`<b>Pattern.</b> ${early.map(e => `${e.name} (${boxOf(e.box).n}, ${e.tenM} months, ${e.theme})`).join("; ") || "None"}.`, `<b>Likely cause.</b> ${early.some(e => e.theme === "Onboarding") ? "A weak first 90 days" : "Role mismatch at hiring"}.`, `<b>What would move it.</b> Check the day-1 to day-90 touchpoints for ${[...new Set(early.map(e => boxOf(e.box).n))].join(", ") || "these boxes"}.`] }));
    R.now.push(I({ id: "crithigh", title: "Critical or HiPo people at flight risk", val: frAll.length, tone: frHi.length ? "r" : frAll.length ? "a" : "g", why: `${frHi.length} High · ${frAll.length - frHi.length} Medium`, kind: "people", people: frAll, analysis: ctxPeople(frAll), acts: ["Stay conversation", "Growth or pay case", "Name a successor", "Other"] }));
    R.now.push(I({ id: "nogrowth", title: "Critical people with no growth plan", val: noGrowth.length, tone: noGrowth.length ? "a" : "g", why: "Critical role, no career path on record", kind: "people", people: noGrowth, analysis: ctxPeople(noGrowth, { cause: "The future career path is blank on their employee record.", move: `Add a career path by ${fmtD(addD(30))} for ${noGrowth.map(p => p.name).slice(0, 3).join(", ") || "everyone"}.` }), acts: ["Growth plan", "Other"] }));
    R.now.push(I({ id: "critexit", title: "Critical people who left", val: ex.filter(e => e.crit).length, tone: ex.filter(e => e.crit).length ? "r" : "g", why: ex.filter(e => e.crit).map(e => `${e.name} (${boxOf(e.box).n})`).join(", ") || "None in 12 months", kind: "exits", exits: ex.filter(e => e.crit), acts: ["Review successors in the box", "Pay review for remaining critical people", "Other"], analysis: [`<b>Pattern.</b> ${ex.filter(e => e.crit).map(e => `${e.name} left ${boxOf(e.box).n} after ${e.tenM} months (${e.theme})`).join("; ") || "None"}.`, `<b>Likely cause.</b> ${ex.filter(e => e.crit).map(e => e.theme).join(", ") || "Not recorded"}.`, `<b>What would move it.</b> Review pay versus band for the remaining critical people in ${[...new Set(ex.filter(e => e.crit).map(e => boxOf(e.box).n))].join(", ") || "these boxes"} and confirm their successors.`] }));
    R.now.push(I({ id: "heavy", title: "Boxes under heavy workload", val: heavy.length, tone: heavy.length ? "r" : "g", why: heavy.length ? heavy.map(b => `${b.n}: ${membersOf(b.id).filter(p => p.over >= 3).length} people overloaded`).join(" · ") : "No box above the threshold", kind: "boxes", boxes: heavy, analysis: ctxBoxes(heavy, { cause: `${heavy.map(b => `${b.n} is at ${boxStats(b).hc}/${b.target} headcount with ${STUCK.filter(w => w.box === b.id && w.days > 3).length} items stuck over 3 days`).join("; ") || "—"}.` }), acts: ["Workload rebalance", "Staff to target", "Other"] }));
    R.now.push(I({ id: "lowpay", title: "Boxes paid below band", val: lowPay.length, tone: lowPay.length ? "a" : "g", why: lowPay.length ? lowPay.map(b => `${b.n} at ${Math.round(b.compa * 100)}%`).join(" · ") : "All boxes at or near band midpoint", kind: "boxes", boxes: lowPay, analysis: ctxBoxes(lowPay, { cause: `Average pay sits at ${lowPay.map(b => `${Math.round(b.compa * 100)}%`).join(", ")} of the band midpoint, below the company average of ${Math.round(avg(BOXES.map(b => b.compa)) * 100)}%.`, move: `Pay review for critical and HiPo people first: ${ppl.filter(p => lowPay.some(b => b.id === p.box) && (p.crit || isHipo(p))).map(p => p.name).slice(0, 3).join(", ") || "none named"}.` }), acts: ["Pay review", "Other"] }));
  }
  if (role === "mgr") {
    R.right.push(I({ id: "hipo", title: "HiPos in your team", val: hipo.length, tone: "g", why: hipo.map(p => first(p.name)).slice(0, 4).join(", ") || "None yet", kind: "people", people: hipo, analysis: ctxPeople(hipo, { cause: `Every one of them has a ${HIPO_RULE()}.`, move: "Give each one a stretch outcome this cycle and keep pay in band." }) }));
    R.right.push(I({ id: "quality", title: "Critical people doing high-quality work", val: dense.length, tone: "g", why: `${dense.length} of ${crit.length} critical people rated 4+`, kind: "people", people: dense, project: true, analysis: ctxPeople(dense, { cause: `Projects: ${dense.filter(p => p.project).map(p => p.project).slice(0, 2).join("; ") || "—"}.`, move: "Recognise the project outcome publicly; check their load." }) }));
    R.right.push(succI);
    R.wrong.push(I({ id: "stuck", title: "Work stuck waiting on others", val: stuck.filter(w => w.days > 3).length, tone: stuck.filter(w => w.days > 3).length > 2 ? "a" : "g", why: "Tasks or PRs waiting more than 3 days (GitHub, Asana) · auto-nudge goes to the manager", kind: "stuck", stuck, analysis: [`<b>Pattern.</b> ${stuck.filter(w => w.days > 3).length} items waiting more than 3 days; ${[...new Set(stuck.map(w => w.on))].slice(0, 2).join(" and ")} are the most-waited-on.`, `<b>Likely cause.</b> Reviews and approvals pile up on one or two senior people.`, `<b>What would move it.</b> Rotate reviewers and set a 48-hour review rule; the auto-nudge already went to the manager.`] }));
    R.wrong.push(I({ id: "drop", title: "Rating drops of 1+", val: drop.length, tone: drop.length ? "a" : "g", why: `After ${CYCLES[3]}`, kind: "people", people: drop, analysis: ctxPeople(drop) }));
    R.wrong.push(I({ id: "early", title: "Early attrition in your boxes", val: early.length, tone: early.length ? "r" : "g", why: early.map(e => e.name).join(", ") || "None in 12 months", kind: "exits", exits: early, analysis: [`<b>Pattern.</b> ${early.map(e => `${e.name} (${e.tenM} months, ${e.theme})`).join("; ") || "None"}.`, `<b>What would move it.</b> Tighten the role brief and the first-90-day plan.`] }));
    R.wrong.push(I({ id: "themes", title: "Exit themes", val: ex.length, tone: ex.length ? "a" : "g", why: [...new Set(ex.map(e => e.theme))].join(", ") || "No exits", kind: "exits", exits: ex, analysis: [`<b>Pattern.</b> ${Object.entries(ex.reduce((a, e) => (a[e.theme] = (a[e.theme] || 0) + 1, a), {})).map(([t, n]) => `${t} ×${n}`).join(", ") || "—"}.`] }));
    R.now.push(I({ id: "hipoflight", title: "HiPos at flight risk", val: hipo.filter(p => isAtRisk(p)).length, tone: hipo.some(p => flight(p) === "High") ? "r" : hipo.some(p => isAtRisk(p)) ? "a" : "g", why: hipo.filter(p => isAtRisk(p)).map(p => `${first(p.name)} (${flight(p)})`).join(", ") || "None", kind: "people", people: hipo.filter(p => isAtRisk(p)), analysis: ctxPeople(hipo.filter(p => isAtRisk(p))), acts: ["Stay conversation", "Growth or pay case", "Other"] }));
    R.now.push(I({ id: "unhappy", title: "Unhappy stars", val: unhappy.length, tone: unhappy.length ? "r" : "g", why: "HiPo, no promotion in 24 months, underpaid, not recognised", kind: "people", people: unhappy, analysis: ctxPeople(unhappy), acts: ["Growth or pay case", "Recognise", "Other"] }));
    const well = ppl.filter(p => p.health);
    R.now.push(I({ id: "well", title: "Wellbeing check needed", val: well.length, tone: well.length ? "r" : "g", why: well.length ? "Your HRBP will brief you privately; no details are shown here" : "None", kind: "people", people: well, analysis: ["<b>Note.</b> Wellbeing flags are raised by HRBPs. Talk to your HRBP first; never ask about health details."] }));
    R.now.push(I({ id: "nogrowth", title: "Critical people with no growth plan", val: noGrowth.length, tone: noGrowth.length ? "a" : "g", why: "No career path on record", kind: "people", people: noGrowth, analysis: ctxPeople(noGrowth, { move: `Add a career path for each by ${fmtD(addD(30))}.` }), acts: ["Growth plan", "Other"] }));
  }
  if (role === "hrbp") {
    const st = STAGES.map(([id]) => stageInfo(id, ppl, bx)), stG = st.filter(s => s.rag === "g");
    const L = LOGS.filter(l => bx.some(b => b.hrbp === l.hrbp)), cl = L.filter(l => tstat(l) !== "open");
    R.right.push(I({ id: "stages", title: "Lifecycle stages in green", val: `${stG.length}/${STAGES.length}`, tone: stG.length >= 4 ? "g" : "a", why: STAGES.filter((s, i) => st[i].rag === "g").map(s => s[1]).join(", ") || "None yet", kind: "stages", stages: st, analysis: [`<b>Pattern.</b> Green: ${STAGES.filter((s, i) => st[i].rag === "g").map(s => s[1]).join(", ") || "none"}. Red: ${STAGES.filter((s, i) => st[i].rag === "r").map(s => s[1]).join(", ") || "none"}.`, `<b>Likely cause.</b> Red stages have overdue critical touchpoints or several open risks.`, `<b>What would move it.</b> Clear the overdue critical touchpoints first.`] }));
    R.right.push(I({ id: "ontime", title: "Touchpoints on time", val: pct(cl.filter(l => tstat(l) === "ontime").length, cl.length) + "%", tone: "g", why: `${cl.length} touchpoints closed`, kind: "logs", logs: L, analysis: [`<b>Pattern.</b> ${STAGES.map(([id, n]) => { const x = cl.filter(l => TP.find(t => t.id === l.tp).st === id); return `${n} ${pct(x.filter(l => tstat(l) === "ontime").length, x.length)}%`; }).join(" · ")}.`] }));
    R.right.push(succI);
    const hot = bx.filter(b => EXIT_MGR(b.id) >= 2), lowPsy = bx.filter(b => PSYCH[b.id] < 55);
    R.wrong.push(I({ id: "early", title: "Early attrition", val: early.length, tone: early.length ? "r" : "g", why: early.map(e => `${e.name} · ${e.tenM} months`).join(", ") || "None", kind: "exits", exits: early, analysis: [`<b>Pattern.</b> ${early.map(e => `${e.name} (${e.theme})`).join("; ") || "None"}.`, "<b>What would move it.</b> Check the day-1 to day-90 touchpoints for these boxes."] }));
    R.wrong.push(I({ id: "hotspot", title: "Manager hotspot", val: hot.length, tone: hot.length ? "r" : "g", why: hot.map(b => `${b.n}: exits cite the manager`).join(" · ") || "None", kind: "boxes", boxes: hot, analysis: ctxBoxes(hot, { cause: "Exit interviews cite the manager and attrition is above the company average.", move: "Coaching plan with the manager and their manager; escalate if no change in a quarter." }), acts: ["Coach the manager", "Other"] }));
    R.wrong.push(I({ id: "psych", title: "Low psychological safety", val: lowPsy.length, tone: lowPsy.length ? "a" : "g", why: lowPsy.map(b => `${b.n} ${PSYCH[b.id]}%`).join(" · ") || "All boxes above 55%", kind: "boxes", boxes: lowPsy, analysis: ctxBoxes(lowPsy, { cause: "Survey scores below 55% on raising concerns.", move: "Work with the box owner on how concerns are raised and handled; repeat the pulse in 6 weeks." }) }));
    R.wrong.push(I({ id: "drop", title: "Rating drops of 1+", val: drop.length, tone: drop.length ? "a" : "g", why: `After ${CYCLES[3]}`, kind: "people", people: drop, analysis: ctxPeople(drop) }));
    const quiet = ppl.filter(p => p.incDl), well = ppl.filter(p => p.health), leave = ppl.filter(p => p.leave > 180), nj = ppl.filter(p => p.ramp === "behind" || p.connected === false);
    const atRisk = ppl.filter(p => isAtRisk(p)).sort((a, b) => riskOf(b) - riskOf(a)), atHigh = atRisk.filter(p => flight(p) === "High");
    R.now.push(I({ id: "atrisk", title: "People at flight risk", val: atRisk.length, tone: atHigh.length ? "r" : atRisk.length ? "a" : "g", why: atRisk.length ? `${atHigh.length} High · ${atRisk.length - atHigh.length} Medium${atHigh.length ? ` · ${atHigh.slice(0, 2).map(p => p.name).join(", ")}` : ""}` : "No one on High or Medium", kind: "people", people: atRisk, analysis: ctxPeople(atRisk), acts: ["Stay conversation", "Growth or pay case", "Coach the manager", "Other"] }));
    R.now.push(I({ id: "quiet", title: "Quiet exits", val: quiet.length, tone: quiet.length ? "r" : "g", why: "Off-cycle increment letter download (HRBP only)", kind: "people", people: quiet, analysis: ctxPeople(quiet, { move: "Stay conversation within a week; never confront the person about the download." }), acts: ["Stay conversation", "Other"] }));
    R.now.push(I({ id: "unhappy", title: "Unhappy stars", val: unhappy.length, tone: unhappy.length ? "r" : "g", why: "HiPo + no promotion 24 months + underpaid + not recognised", kind: "people", people: unhappy, analysis: ctxPeople(unhappy), acts: ["Stay conversation", "Growth or pay case", "Other"] }));
    R.now.push(I({ id: "well", title: "Wellbeing flags", val: well.length, tone: well.length ? "r" : "g", why: "HRBP-generated · confidential", kind: "people", people: well, analysis: ["<b>Guideline.</b> Private check-in within 3 days; share EAP and leave options."] }));
    R.now.push(I({ id: "leave", title: "Leave not taken in 6 months", val: leave.length, tone: leave.length ? "a" : "g", why: "Nudge the manager and the employee", kind: "people", people: leave, analysis: ctxPeople(leave), acts: ["Nudge manager and employee", "Other"] }));
    R.now.push(I({ id: "nj", title: "Joiners behind or not connected", val: nj.length, tone: nj.length ? "a" : "g", why: "By day 60", kind: "people", people: nj, analysis: ctxPeople(nj), acts: ["Assign a buddy", "Other"] }));
  }
  /* an insight whose source is missing says so; it never shows a reassuring zero */
  const NEED = { boxok: "margin", redbox: "margin", stress: "load", drop: "prev", heavy: "over", lowpay: "compa", unhappy: "star", well: "health", stuck: "stuck", ontime: "logs", hotspot: "themes", psych: "psych", quiet: "incDl", leave: "leave" };
  if (ppl.some(p => p.joined < 120) && !HAS.ramp) NEED.nj = "ramp";
  const manual = bx.some(b => boxRag(b) !== "n");
  ["right", "wrong", "now"].forEach(k => R[k].forEach(x => { const n = NEED[x.id];
    if (n && !HAS[n] && !(n === "margin" && manual)) Object.assign(x, { nd: true, val: "–", unit: "", tone: "n", pr: "P2", why: needs(n), analysis: [`<b>No data yet.</b> This insight needs ${SRC_N[n]}.`, `<b>What happens next.</b> It fills in by itself once that data is loaded.`], read: [] });
    if ((x.kind === "people" && !x.people.length || x.kind === "succ" && !x.roles.length) && !x.nd && String(x.val).startsWith("NaN")) Object.assign(x, { val: "–", tone: "n", nd: true, read: [], why: "No critical roles in this view" });
    x.pr = x.pr || TONE_PR[x.tone]; }));
  return enrich(R, role, ppl, bx);
}

/* ---------- risk patterns (combinations) and early warnings, grouped ---------- */
const WGROUPS = [
  ["leave", "Leaving risk", ["Flight risk score (High / Watch)", "Flight risk score (High / Watch)- Hipo", "Off-cycle increment letter download", "Internal application declined", "Manager changed recently", "Exit interview themes", "Early attrition (exits within 6 or 12 months)", "Hit rate (were leavers flagged?)"], "Stay conversation"],
  ["burn", "Burnout & wellbeing", ["Leave not taken in 6 months", "After-hours overload for 3+ weeks", "Health risk- mental/ physical/ emotional- HRBP generated signal", "CSM overloaded (accounts / escalations above team average)", "Out-of-hours on-call pages", "Teams status tracking", "Strain: hours vs goal progress (team)", "Return from long leave"], "Workload rebalance"],
  ["grow", "Growth & pay", ["HiPo: no promotion in 24 months or underpaid", "critical people- growth trajectory", "Succession pipeline for critical roles", "Not recognised in 6 months", "Recognition same-set bias"], "Growth or pay case"],
  ["perf", "Performance", ["Rating trend: drop of 1+", "Rating stuck at 3 for 3+ cycles", "Rating stability", "box performance mapping with team perf rating - impact x perf"], "Check-in on performance"],
  ["new", "New joiners", ["New joiner behind ramp or not connected by day 60"], "Assign a buddy"],
  ["team", "Manager & team health", ["Manager effectiveness (four checks)", "Psychological safety", "Fairness parity (gender, location, team)", "Attention equity (perceived fairness)", "Blocked time (Asana / PR review wait)", "Helpdesk themes and resolution time", "Culture-round score vs outcome", "Network survey", "Referrals"], "Coach the manager"],
  ["good", "Positive signals", ["Initiatives taken up", "Peer-tagged ownership", "Self-started work", "Learning applied rate", "critical people- high quality work", "talent density in critical roles (perf rating in critical roles)", "Internal mobility and fill rate"], "Recognise"],
];
const EXTRA_COMBOS = [
  { n: "Exit ripple", means: "Exit ripple: a box lost 2+ people and a HiPo or critical person there now shows risk", do: "Stay conversations with the rest of the box this week", f: (ppl) => ppl.filter(p => EXITS.filter(e => e.box === p.box).length >= 2 && (p.crit || isHipo(p)) && isAtRisk(p)) },
  { n: "Critical overload", means: "Critical overload: critical role + after-hours 3+ weeks + no leave", do: "Rebalance now and agree leave dates", f: ppl => ppl.filter(p => p.crit && p.over >= 3 && p.leave > 150) },
  { n: "Unrecognised top performer", means: "Unrecognised top performer: rated 4+ and not recognised in 6 months", do: "Recognise something specific this week", f: ppl => ppl.filter(p => cur(p) >= 4 && p.recog > 180) },
];
function patternRows(role, ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), ex = EXITS.filter(e => ids.has(e.box)), out = [];
  COMBOS.forEach(c => { const pr = prioOf(c.n, role); if (pr === "Do not use") return; const r = { kind: "combo", pr, name: c.means ? c.means.split(":")[0] : c.n, means: c.means || c.n, do: c.do || "", act: "Stay conversation" };
    if (c.n.startsWith("Exit themes")) { r.boxes = bx.filter(b => EXIT_MGR(b.id) >= 2 || (EXIT_MGR(b.id) >= 1 && PSYCH[b.id] < 55)); r.name = "Manager hotspot"; r.act = "Coach the manager"; }
    else if (c.n === "HiPo exit") { r.exits = ex.filter(e => e.hipo); }
    else if (c.n === "ATLs") { r.atl = ATL.filter(a => ids.has(a.box)); r.boxes = r.atl.map(a => boxOf(a.box)); r.name = "Asked to leave (ATL)"; r.means = "Asked to leave (ATL): involuntary exits in a box"; r.do = "Precautionary: check the mood of the remaining team within 2 weeks. ATLs can spread negative sentiment and, if left alone, push others to leave."; r.act = "Team mood check"; }
    else if (c.n.startsWith("Manager change")) { r.people = ppl.filter(p => p.mgrChg != null && p.mgrChg <= 180 && prev(p) - cur(p) >= 1); }
    else { r.people = ppl.filter(p => combosOf(p).some(x => x.n === c.n)); }
    if (role === "mgr" && c.n.startsWith("IJP declined")) r.name = "Growth stalled";
    const nk = c.n.startsWith("Exit themes") ? "themes" : c.n === "ATLs" ? "atl" : c.n === "HiPo exit" ? null : c.n.startsWith("Manager change") ? "mgrChg" : c.n.startsWith("Joiner") ? "ramp" : c.n.startsWith("Increment") ? "incDl" : c.n.startsWith("IJP") ? "ijp" : c.n.startsWith("After-hours") ? "over" : c.n.startsWith("Rating stuck") ? "prev" : "star"; if (nk && !HAS[nk]) r.nd = nk;
    out.push(r); });
  const XN = { "Critical overload": "over", "Unrecognised top performer": "recog" };
  EXTRA_COMBOS.forEach(c => out.push({ nd: XN[c.n] && !HAS[XN[c.n]] ? XN[c.n] : undefined,  kind: "combo", pr: c.n === "Unrecognised top performer" ? "P1" : "P0", name: c.n, means: c.means, do: c.do, people: c.f(ppl), act: c.n === "Unrecognised top performer" ? "Recognise" : "Workload rebalance" }));
  const sr = sigRows(role, ppl, bx);
  WGROUPS.forEach(([id, n, list, act]) => { const rows = sr.filter(r => list.includes(r.s.n)); if (!rows.length) return; const pr = rows.reduce((a, r) => r.pr < a ? r.pr : a, "P2");
    const people = [...new Set(rows.flatMap(r => r.people || []))], boxes = [...new Set(rows.flatMap(r => r.boxes || []))], exits = [...new Set(rows.flatMap(r => r.exits || []))];
    out.push({ nd: rows.every(r => r.n == null) ? SIG_NEED[rows[0].s.n] || "src" : undefined, kind: "group", gid: id, pr: id === "good" ? "P2" : pr, name: n, rows, people, boxes, exits, act, good: id === "good" }); });
  out.forEach(r => { r.n = r.nd ? null : r.people ? r.people.length : r.boxes ? r.boxes.length : r.exits ? r.exits.length : 0; r.crit = (r.people || []).filter(p => p.crit || isHipo(p)); });
  return out;
}
const patternsFor = (seg, role, ppl, bx) => { const all = patternRows(role, ppl, bx); return (seg === "right" ? all.filter(r => r.good) : seg === "now" ? all.filter(r => !r.good && r.pr === "P0") : seg === "wrong" ? all.filter(r => !r.good && r.pr !== "P0") : all.filter(r => !r.good)).sort((a, b) => (a.kind === "combo" ? 0 : 1) - (b.kind === "combo" ? 0 : 1) || (a.nd ? 1 : 0) - (b.nd ? 1 : 0) || a.pr.localeCompare(b.pr) || b.n - a.n); };
function patternTip(r) { if (r.nd) return tip(r.name, needs(r.nd), r.means || "", ""); const q = patRead(r); return tip(r.name, patInfo(r), q.s, q.a); }
function patternBody(r, key) {
  const head = `<div class="pb-h"><div><b>${esc(r.means || r.name)}</b>${r.do ? `<p class="sm muted">${esc(r.do)}</p>` : ""}${r.n ? (() => { const q = patRead(r); return `<p class="sm spec"><b>Insight</b> ${esc(q.s)}</p><p class="sm spec"><b>Analysis</b> ${esc(q.a)}</p>`; })() : ""}</div><button class="btn sm" ${on(() => actionThis(r.name, [r.act, "Stay conversation", "Coach the manager", "Recognise", "Other"], r.people || []))}>${ic("bolt", 13)}${dashRole() === "cxo" ? "Delegate" : "Assign & notify"}</button></div>`;
  if (r.nd) return `<div class="pb-h"><div><b>${esc(r.means || r.name)}</b>${r.do ? `<p class="sm muted">${esc(r.do)}</p>` : ""}</div></div><p class="empty">${esc(needs(r.nd))}.</p>`;
  if (r.kind === "group") return head + `<div class="sigchips">${r.rows.filter(x => x.n).map(x => `<button class="fchip" ${on(() => openSig(x))} ${sigTip(x)}>${esc(x.s.n.replace("- HRBP generated signal", ""))} · <b>${x.n}</b></button>`).join("") || `<span class="faint sm">Nothing firing</span>`}</div>` + (r.people.length ? peopleTable(r.people, { key: key + ":" + r.name, limit: 5 }) : r.boxes.length ? boxTable(r.boxes) : r.exits.length ? exitTable(r.exits) : "");
  return head + (r.atl ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Box</th><th>Box owner</th><th>Asked to leave</th><th>When</th><th>Remaining team at High / Medium risk</th></tr></thead><tbody>${r.atl.map(a => { const b = boxOf(a.box), m = membersOf(a.box); return `<tr class="click" ${clk(() => drill(b.n, "Remaining team after ATL", m))}><td><b class="sm">${esc(b.n)}</b></td><td class="sm">${esc(b.owner)}</td><td>${a.n}</td><td class="sm">${fmtD(a.when)}</td><td>${m.filter(p => flight(p) === "High").length} / ${m.filter(p => flight(p) === "Medium").length}</td></tr>`; }).join("")}</tbody></table></div>` : r.people ? peopleTable(r.people, { key: key + ":" + r.name, limit: 5 }) : r.boxes ? boxTable(r.boxes) : exitTable(r.exits || []));
}
function patternTabs(seg, role, ppl, bx, key) {
  const rows = patternsFor(seg, role, ppl, bx); if (!rows.length) return `<p class="empty">Nothing here right now.</p>`;
  const k = "pt:" + key + seg, selN = S.sub[k] && rows.find(r => r.name === S.sub[k]) ? S.sub[k] : (rows.find(r => r.n) || rows[0]).name, r = rows.find(x => x.name === selN);
  return `<div class="ptabs">${rows.map(x => `<button class="ptab ${x.name === selN ? "on" : ""} ${x.kind === "combo" ? "cmb" : ""} ${x.n ? "" : "zero"}" ${on(() => { S.sub[k] = x.name; render(); })} ${patternTip(x)}><span>${esc(x.name)}</span><b>${x.n == null ? "–" : x.n}</b>${x.crit && x.crit.length ? `<i class="cdot" title="${x.crit.length} critical or HiPo">${x.crit.length}</i>` : ""}</button>`).join("")}</div><div class="pbody">${patternBody(r, key)}</div>`;
}

/* ---------- tabs at the top: whole card clickable, hover shows Information / Insight / Analysis ---------- */
function infoTabs(R, cur) {
  return `<div class="itabs">${TABS3.map(([k, n, d]) => { const list = [...R[k]].sort((a, b) => (a.nd ? 1 : 0) - (b.nd ? 1 : 0) || prOrd(a) - prOrd(b)), hot = list.filter(x => x.tone === "r").length, amb = list.filter(x => x.tone === "a").length;
    const big = k === "right" ? list.filter(x => x.tone === "g").length : list.filter(x => x.tone !== "g" && !x.nd).length, top = list.filter(x => !x.nd && (k === "right" || x.tone !== "g"));
    return `<div class="itab t-${k} ${cur === k ? "on" : ""}" ${clk(() => { S.cxoTab = k; openTab(k); })} ${tabTip(n, big, k, top)}>
      <span class="it-top"><b>${n}</b><span class="xs faint">${d}</span></span>
      <span class="it-num">${num(big)}<small>${k === "right" ? "strengths" : k === "wrong" ? "to fix this cycle" : "to act on"}</small></span>
      <span class="it-lines">${top.slice(0, 2).map(x => `<span>${esc(x.title)} · <b>${esc(x.val)}</b></span>`).join("") || `<span class="faint">All clear</span>`}</span>
      <span class="it-go">Open details →</span>
      ${k !== "right" && hot ? `<span class="it-badge r">${hot} red</span>` : k !== "right" && amb ? `<span class="it-badge a">${amb} amber</span>` : ""}</div>`; }).join("")}</div>`;
}
/* ---------- smart table: sort, filter, click-to-drill ---------- */
function stable(key, rows, cols, o = {}) {
  const st = S.tf[key] || (S.tf[key] = { q: "", sk: null, sd: 1, fl: {} });
  let r = rows.filter(x => !st.q || (o.text ? o.text(x) : JSON.stringify(x)).toLowerCase().includes(st.q.toLowerCase()));
  cols.forEach(c => { if (c.f && st.fl[c.k]) r = r.filter(x => String(c.f(x)) === st.fl[c.k]); });
  const sc = cols.find(c => c.k === st.sk); if (sc) r = [...r].sort((a, b) => { const A = sc.s ? sc.s(a) : sc.f ? sc.f(a) : 0, B = sc.s ? sc.s(b) : sc.f ? sc.f(b) : 0; return (A > B ? 1 : A < B ? -1 : 0) * st.sd; });
  const fcols = cols.filter(c => c.f), active = Object.values(st.fl).filter(Boolean).length;
  const bar = `<div class="tbar"><input class="inp" placeholder="Search" value="${esc(st.q)}" ${(() => { const i = H.length; H.push(e => { st.q = e.target.value; render(); }); return `data-blur="${i}"`; })()}>${fcols.map(c => { const vals = [...new Set(rows.map(c.f))].filter(v => v !== "" && v != null).sort(); return sel(st.fl[c.k] || "", [["", c.h + ": all"], ...vals.map(v => [String(v), String(v)])], v => { st.fl[c.k] = v; }, c.h); }).join("")}${active || st.q ? `<button class="link" style="margin:0" ${on(() => { st.fl = {}; st.q = ""; render(); })}>Clear filters</button>` : ""}<span class="xs faint">${r.length} of ${rows.length}</span></div>`;
  const th = cols.map(c => `<th ${c.s || c.f ? `class="sortable" ${clk(() => { if (st.sk === c.k) st.sd = -st.sd; else { st.sk = c.k; st.sd = 1; } render(); })}` : ""}>${c.h}${st.sk === c.k ? (st.sd > 0 ? " ↑" : " ↓") : ""}</th>`).join("");
  const lim = o.limit && !st.all ? o.limit : 1e9;
  return bar + `<div class="tblwrap"><table class="tbl ptbl"><thead><tr>${th}</tr></thead><tbody>${r.slice(0, lim).map(x => `<tr class="${o.row ? "click" : ""}" ${o.row ? clk(() => o.row(x)) : ""}>${cols.map(c => `<td>${c.v(x, v => st.fl[c.k] = v)}</td>`).join("")}</tr>${(s => s ? `<tr class="subr"><td colspan="${cols.length}">${s}</td></tr>` : "")(o.sub ? o.sub(x) : "")}`).join("") || `<tr><td colspan="${cols.length}" class="empty">No rows match.</td></tr>`}</tbody></table></div>${r.length > lim ? `<button class="link" ${on(() => { st.all = 1; render(); })}>Show all ${r.length} →</button>` : ""}`;
}
/* a chip that filters its table when clicked (drill on the data point) */
const fchip = (key, colK, val, html) => `<span class="drillc" role="button" ${on(() => { const st = S.tf[key] || (S.tf[key] = { q: "", sk: null, sd: 1, fl: {} }); st.fl[colK] = st.fl[colK] === val ? "" : val; render(); })} title="Click to show only ${esc(val)}">${html}</span>`;
const RAGW = { g: "Green", a: "Amber", r: "Red", n: "Not set" };
function whyCell(p) { const w = whyOf(p), more = S.dash === "mgr" ? whyList(p).filter(x => x !== CONF) : []; return `<div class="sigc">${w.out.slice(0, 3).map(s => `<span>${esc(s.d)}</span>`).join("")}${w.conf ? `<span class="faint">${ic("lock", 11)} ${w.conf} confidential signal (HRBP only)</span>` : ""}${!w.out.length && more.length ? more.slice(0, 3).map(x => `<span>${esc(x)}</span>`).join("") : !w.out.length && !w.conf ? `<span class="faint">No signal firing</span>` : ""}</div>`; }
function peopleTable(list, o = {}) {
  if (!list.length) return `<p class="empty">No one here right now.</p>`;
  const key = o.key || ("pt:" + S.route + ":" + (o.title || list.length));
  const cols = [
    { k: "name", h: "Employee", v: p => `${pname(p)}${tagChips(p) ? `<div class="tags">${tagChips(p)}</div>` : ""}`, s: p => p.name },
    { k: "lvl", h: "Level", v: p => p.level, f: p => p.level },
    { k: "box", h: "Box", v: p => esc(boxOf(p.box).n), f: p => boxOf(p.box).n },
    { k: "own", h: "Box owner", v: p => esc(ownerOf(p)), f: p => ownerOf(p) },
    ...(o.extra || []),
    { k: "rag", h: "Employee status", v: p => fchip(key, "rag", RAGW[ragOf(p)], ragChip(ragOf(p))), f: p => RAGW[ragOf(p)], s: p => ({ r: 0, a: 1, g: 2 })[ragOf(p)] },
    { k: "fr", h: "Flight risk", v: p => fchip(key, "fr", flight(p), chip(flight(p), toneOfFlight(flight(p)))), f: p => flight(p), s: p => ({ High: 0, Medium: 1, Low: 2, "Not set": 3 })[flight(p)] },
    { k: "rat", h: `Ratings ${CY.prev} · ${CY.now}`, v: p => rpills(p), s: p => cur(p) },
    ...(o.project && list.some(p => p.project) ? [{ k: "proj", h: "High-impact project", v: p => p.project ? `<span class="sm">${esc(p.project)}</span><div class="xs faint">${esc(p.projSrc)}</div>` : `<span class="faint">–</span>` }] : []),
    { k: "why", h: "Why flagged", v: p => whyCell(p) },
  ];
  return stable(key, list, cols, { row: profile, text: p => p.name + " " + p.title + " " + boxOf(p.box).n, limit: o.limit, sub: S.dash === "mgr" ? rowActs : null });
}

/* ================= pages ================= */
const actLabel = () => dashRole() === "cxo" ? "Delegate" : "Assign & notify";
const whoSplit = ppl => S.who === "mgr" ? ppl.filter(p => reportsOf(p.name).length || lvlN(p.level) >= 5) : ppl.filter(p => !reportsOf(p.name).length && lvlN(p.level) < 5);
const whoSeg = () => seg([["mgr", "Managers & box owners"], ["emp", "Employees"]], S.who, v => { S.who = v; S.sub = {}; });
const scoped = k => { const s = scopeFor(k); return k === "cxo" ? { ppl: whoSplit(s.ppl), bx: s.bx } : s; };

/* ---------- extra tables ---------- */
function succTable(roles, key = "succ") {
  const rows = []; roles.forEach(p => { const c = []; rows.push({ p, c: null }); c.forEach(x => rows.push({ p, c: x, cp: P_(x.name) })); });
  return stable(key, rows, [
    { k: "role", h: "Critical role", v: r => `<b class="sm">${esc(r.p.title)}</b><div class="xs faint">${esc(r.p.name)} · ${r.p.level}</div>`, s: r => r.p.title, f: r => r.p.title.includes("Box owner") ? "Box owner roles" : "Other critical roles" },
    { k: "box", h: "Role's box", v: r => esc(boxOf(r.p.box).n), f: r => boxOf(r.p.box).n },
    { k: "cand", h: "Succession candidate", v: r => r.c ? `<a class="plink" ${on(() => profile(r.cp))}>${esc(r.c.name)}</a><div class="xs faint">${r.cp.level} · ${esc(r.cp.title)}</div>` : `<span class="faint">Not named yet</span>`, s: r => r.c ? r.c.name : "~" },
    { k: "cbox", h: "Candidate's box", v: r => r.c ? esc(boxOf(r.c.box).n) : "–" },
    { k: "ready", h: "Readiness", v: r => r.c ? chip(READY[r.c.ready], r.c.ready === "now" ? "g" : r.c.ready === "1y" ? "b" : "a") : chip(READY[r.p.succ] || "Not assessed", r.p.succ === "now" ? "g" : r.p.succ === "1y" ? "b" : "a"), f: r => READY[r.p.succ] || "Not assessed", s: r => ({ now: 0, "1y": 1, "2y": 2, ic: 3 })[r.p.succ] ?? 4 },
    { k: "rat", h: "Ratings", v: r => rpills(r.p) },
    { k: "rag", h: "Status", v: r => ragChip(ragOf(r.p)) },
    { k: "plan", h: "Action planned during readiness", v: r => r.c ? `<span class="sm">${esc(r.c.plan)}</span>` : `${r.p.succNotes ? `<span class="sm">${esc(r.p.succNotes)}</span><br>` : ""}<button class="btn ghost sm" ${on(() => actionThis(`Name a successor for ${r.p.title}`, ["Name a successor", "Other"], [r.p]))}>Name a successor</button>` },
  ], { text: r => r.p.title + r.p.name + (r.c ? r.c.name : "") });
}
function hireTable(list, key = "hire") {
  return stable(key, list, [
    { k: "box", h: "Box", v: h => `<b class="sm">${esc(boxOf(h.box).n)}</b>`, f: h => boxOf(h.box).n },
    { k: "pos", h: "Hiring position", v: h => esc(h.pos), s: h => h.pos },
    { k: "own", h: "Box owner", v: h => esc(boxOf(h.box).owner), f: h => boxOf(h.box).owner },
    { k: "hl", h: "Box health · margin", v: h => `${ragChip(boxRag(boxOf(h.box)))} <span class="sm">${pctT(boxOf(h.box).margin)}</span>`, f: h => RAGW[boxRag(boxOf(h.box))] },
    { k: "src", h: "Sourcing", v: h => h.src ? chip(h.src, h.src === "Internal" ? "v" : "") : "–", f: h => h.src },
    { k: "st", h: "Hiring status", v: h => chip(h.st, ["Offer accepted", "Offer made"].includes(h.st) ? "g" : h.st === "On hold" ? "a" : "b"), f: h => h.st },
    { k: "d", h: "Days open", v: h => `<span class="${h.days > 45 ? "late" : ""}">${h.days}</span>`, s: h => h.days },
  ], { text: h => h.pos + boxOf(h.box).n });
}
function stuckTable(list, key = "stuck", limit) {
  return stable(key, list, [
    { k: "item", h: "What is stuck", v: w => `<b class="sm">${esc(w.item)}</b><div class="xs faint">${w.src}</div>` },
    { k: "who", h: "Waiting", v: w => `<a class="plink" ${on(() => profile(P_(w.who)))}>${esc(w.who)}</a>`, f: w => w.who },
    { k: "on", h: "Waiting on", v: w => esc(w.on), f: w => w.on },
    { k: "box", h: "Box", v: w => esc(boxOf(w.box).n), f: w => boxOf(w.box).n },
    { k: "own", h: "Box owner", v: w => esc(boxOf(w.box).owner) },
    { k: "d", h: "Days waiting", v: w => `<b class="${w.days > 3 ? "late" : ""}">${w.days}</b>`, s: w => w.days },
    { k: "n", h: "Auto-nudge", v: w => (w.days > 3 ? `<span class="chip g">Sent to ${esc(P_(w.who)?.mgr || "manager")} on ${fmtD(addD(-(w.days - 3)))}</span>` : `<span class="faint xs">Goes out on day 4</span>`) + `<div class="acts" style="margin-top:6px">${msgBtn(() => stuckMsg(w))}<a class="btn ghost sm" href="${outlookLink(w.on, "Unblock: " + w.item)}" target="_blank" rel="noopener">${ic("cal", 13)}Book</a></div>${msgChip(w.id)}`, f: w => w.days > 3 ? "Nudge sent" : "Not yet" },
  ], { limit, text: w => w.item + w.who + w.on });
}
const LOGST = ["Open", "In progress", "Done", "Blocked"];
function logTable(L, key = "logs", o = {}) {
  return stable(key, L, [
    { k: "tp", h: "Touchpoint", v: l => { const t = TP.find(x => x.id === l.tp); return `<b class="sm">${esc(t.n)}</b><div class="xs faint">${esc(t.slaTxt)}</div>`; }, f: l => TP.find(x => x.id === l.tp).n },
    { k: "emp", h: "Employee", v: l => l.conf ? `<span class="faint">${ic("lock", 11)} Confidential case</span>` : (P_(l.emp) ? `<a class="plink" ${on(() => profile(P_(l.emp)))}>${esc(l.emp)}</a>` : esc(l.emp)) },
    { k: "hrbp", h: "HRBP", v: l => esc(l.hrbp), f: l => l.hrbp },
    { k: "due", h: "Due", v: l => fmtD(addD(tdue(l))), s: l => tdue(l) },
    { k: "sla", h: "SLA", v: l => { const s = tstat(l); return chip(s === "ontime" ? "On time" : s === "late" ? "Closed late" : s === "overdue" ? "Overdue" : "Open", s === "ontime" ? "g" : s === "overdue" ? "r" : s === "late" ? "a" : "b"); }, f: l => ({ ontime: "On time", late: "Closed late", overdue: "Overdue", open: "Open" })[tstat(l)] },
    { k: "st", h: "Task status", v: l => sel(S.logSt[l.id] || (tstat(l) === "ontime" || tstat(l) === "late" ? "Done" : "Open"), LOGST, v => { S.logSt[l.id] = v; if (v === "Done" && S.logDone[l.id] == null && l.done == null) S.logDone[l.id] = 0; persist(); audit(`Touchpoint ${l.id} → ${v}`); }, "Task status"), f: l => S.logSt[l.id] || (tstat(l) === "ontime" || tstat(l) === "late" ? "Done" : "Open") },
    { k: "act", h: "", v: l => ["ontime", "late"].includes(tstat(l)) ? "" : o.nudgeHrbp ? `<button class="btn ghost sm" ${on(() => compose(logMsg(l)))}>Nudge HRBP</button>` : `<button class="btn ghost sm" ${on(() => escalate(`${TP.find(x => x.id === l.tp).n} · ${l.conf ? "confidential case" : l.emp}`))}>Escalate</button>` },
  ], { text: l => TP.find(x => x.id === l.tp).n + l.emp, limit: o.limit });
}
function stagesTable(st) {
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Stage</th><th>Status</th><th>Needs attention</th><th>Going right</th></tr></thead><tbody>${st.map(s => { const n = STAGES.find(x => x[0] === s.id); return `<tr class="click" ${clk(() => { openStage(s.id); })}><td><b class="sm">${n[2]} ${esc(n[1])}</b></td><td>${ragChip(s.rag)}</td><td class="sm">${s.wrong.map(w => `${esc(w.t)} (${w.n})`).join(" · ") || "–"}</td><td class="sm">${s.right.map(g => `${esc(g.t)} (${g.n})`).join(" · ") || "–"}</td></tr>`; }).join("")}</tbody></table></div>`;
}
function detailOf(x, o = {}) {
  if (x.nd) return `<p class="empty">${esc(x.why)}.</p>`;
  const key = "ins:" + S.dash + ":" + x.id;
  return x.kind === "people" ? peopleTable(x.people, { key, project: x.project }) : x.kind === "boxes" ? boxTable(x.boxes) : x.kind === "exits" ? exitTable(x.exits) : x.kind === "succ" ? succTable(x.roles, key) : x.kind === "hire" ? hireTable(x.hires, key) : x.kind === "stuck" ? stuckTable(x.stuck, key) : x.kind === "logs" ? logTable(x.logs, key, { limit: 25 }) : x.kind === "stages" ? stagesTable(x.stages) : "";
}

/* ---------- Amplify / Course-correct / Act now pages, with the page's tables as tabs on top ---------- */
function pageTabCore(k, selId, open) {
  const t = TABS3.find(x => x[0] === k), dr = dashRole(), sc = scoped(S.dash === "tracker" ? "hrbp" : ["cxo", "mgr", "hrbp"].includes(S.dash) ? S.dash : "hrbp"), R = insightsFor(dr, sc.ppl, sc.bx);
  const list = [...R[k]].sort((a, b) => (a.nd ? 1 : 0) - (b.nd ? 1 : 0) || prOrd(a) - prOrd(b)), mk = "tab:" + S.dash + k, lvl = S.more[mk] || 0, maxP = ["P0", "P1", "P2"][Math.min(2, lvl)];
  let shown = list.filter(x => x.pr <= maxP); if (!shown.length) shown = list.slice(0, 3);
  const sk = "sub:" + S.dash + k, cur_ = selId || S.sub[sk] || (shown[0] && shown[0].id), PAT = "__patterns";
  if (selId) S.sub[sk] = selId;
  const x = list.find(i => i.id === cur_), isPat = cur_ === PAT || !x;
  const tabs = `<div class="subtabs">${shown.map(i => `<button class="stab ${i.id === cur_ ? "on" : ""}" ${on(() => { S.sub[sk] = i.id; S.view = { ...(S.view || {}), an: false }; render(); })} ${insTip(i)}><span class="idot ${i.tone}"></span>${esc(i.title)}<b>${esc(i.val)}</b></button>`).join("")}${list.length > shown.length ? `<button class="stab more" ${on(() => { S.more[mk] = lvl + 1; render(); })}>+ ${list.length - shown.length} more</button>` : ""}<button class="stab pat ${isPat ? "on" : ""}" ${on(() => { S.sub[sk] = PAT; render(); })}>${k === "right" ? "Positive signals" : "Risk patterns & early warnings"}</button></div>`;
  const an = open || (S.view && S.view.an);
  let body;
  if (isPat) body = card(k === "right" ? "Positive signals" : "Risk patterns & early warnings", k === "now" ? "The patterns that need action now, most important first. Hover a tab for numbers; click it for the people." : k === "wrong" ? "Patterns and warnings to fix within this cycle." : "What is going well, by signal.", patternTabs(k, dr, sc.ppl, sc.bx, S.dash));
  else body = `<section class="card ins-head"><div class="ih-l"><span class="idot ${x.tone}"></span><div><h2>${esc(x.title)} <span class="bigv">${esc(x.val)}${x.unit ? " " + esc(x.unit) : ""}</span></h2><p class="sm muted">${esc(x.why)}</p></div></div><div class="ih-r"><button class="btn ${an ? "ghost" : ""} sm" ${on(() => { S.view = { ...(S.view || {}), an: !an, dig: Date.now() }; render(); })}>${ic("spark", 13)}${an ? "Hide analysis" : "Analyze this"}</button><button class="btn sm" ${on(() => actInsight(x))}>${ic("bolt", 13)}${actLabel()}</button></div>
      ${an ? `<div class="an-in">${diya(S.view && S.view.dig && Date.now() - S.view.dig < 1500 ? "dig" : "type", 96)}<div class="analysis">${x.analysis.map(a => `<p class="sm">${a}</p>`).join("")}<p class="xs faint">From your live data. Check before acting.</p></div></div>` : ""}</section>` + card("Details", x.kind === "people" ? "Click a row for the employee page · click a status to filter" : x.kind === "boxes" ? "Click a box for its people" : "", (x.kind === "people" ? STATUS_LEGEND() : "") + detailOf(x));
  return hdr(crumb(t[1]), t[1], t[2], `${S.dash === "cxo" ? whoSeg() : ""}<div class="tabjump">${TABS3.map(([kk, n]) => `<button class="fchip ${kk === k ? "on" : ""}" ${on(() => { S.view = { tab: kk }; S.route = "tab"; render(); })}>${n}</button>`).join("")}</div>${backBtn()}`) + tabs + body;
}
function pageTab() { return pageTabCore(S.view.tab); }
function pageInsight() { const dr = dashRole(), sc = scoped(["cxo", "mgr", "hrbp"].includes(S.dash) ? S.dash : "hrbp"), R = insightsFor(dr, sc.ppl, sc.bx); const k = ["right", "wrong", "now"].find(kk => R[kk].some(i => i.id === S.ins.id)) || S.cxoTab; S.view = { ...(S.view || {}), tab: k }; return pageTabCore(k, S.ins.id, true); }
const STATUS_LEGEND = () => `<div class="keyrow"><span><b>Employee status</b> ${chip("Green", "g", true)} on track ${chip("Amber", "a", true)} watch ${chip("Red", "r", true)} act now</span><span><b>Flight risk</b> ${chip("High", "r")} ${chip("Medium", "a")} ${chip("Low", "g")}</span><span><b>Ratings</b> ${CY.prev} first, then ${CY.now}</span><span><b>HiPo</b> ${HIPO_RULE()}</span><span title="${esc(segRule("HH"))}"><i class="dotstar nova"></i><b>${esc(segName("HH"))}</b></span></div>`;
function pageList() {
  const v = S.view;
  const body = v.boxes ? boxTable(v.boxes) : v.exits ? exitTable(v.exits) : STATUS_LEGEND() + peopleTable(v.people || [], { key: "list:" + v.title });
  return hdr(crumb(v.sub || "List"), `${esc(v.title)} · ${(v.people || v.boxes || v.exits || []).length}`, v.note ? esc(v.note) : esc(v.sub || ""), `${v.people && v.people.length ? `<button class="btn sm" ${on(() => actionThis(v.title, null, v.people))}>${ic("bolt", 13)}${actLabel()}</button>` : ""}${backBtn()}`) + card("", "", body);
}

/* ---------- CXO Compass ---------- */
function pageCXO() {
  const c = cxoName(), base = scopeFor("cxo"), ppl = whoSplit(base.ppl), bx = base.bx, R = insightsFor("cxo", ppl, bx);
  const reps = c === "All" ? CXOS.map(x => [x.n, x.n + " · " + x.fn]) : directsOf(c).filter(p => directsOf(p.name).length).map(p => [p.name, p.name + " · " + boxOf(p.box).n]);
  const right = `${whoSeg()}${S.role === "admin" ? `<label class="persona">CXO ${sel(S.asCxo, ["All", ...CXOS.map(x => x.n)], v => { S.asCxo = v; S.scope = ""; }, "CXO")}</label>` : ""}<label class="persona">View ${sel(S.scope || "", [["", c === "All" ? "Whole organisation" : "All my org"], ...reps], v => S.scope = v, "Reportee")}</label>`;
  const ov = orgView(base.ppl, bx, ["box", "crit"], { compact: true });
  return `<div class="cxo">${hdr(`CXO Compass · ${c === "All" ? "Whole organisation" : esc(c) + " · " + esc(CXOS.find(x => x.n === c)?.fn || "")} · ${S.who === "mgr" ? "Managers & box owners" : "Employees"}`, headline(R), "", right)}
    ${visible("cxo", "tabs") ? infoTabs(R, S.cxoTab) : ""}
    <div class="cxo-main">${visible("cxo", "insights") ? card("Risk patterns & early warnings", "Hover a tab for numbers · click for the people", `<div class="prisk">${riskTrend(ppl)}${patternFold("cxo", ppl, bx, "cxoL")}</div>`, { cls: "fill" }) : ""}
    ${visible("cxo", "orgview") ? card("Organisation", "Hover for information, insight and analysis · click to open", `<div class="orgwrap">${ov.body}</div>`, { right: ov.right, cls: "fill org" }) : ""}</div></div>`;
}

/* ---------- Manager Compass ---------- */
const MANAGERS = () => [...STUBS, ...PEOPLE].filter(p => reportsOf(p.name).length && !CXOS.some(c => c.n === p.name) && (S.role === "admin" || treeOf(ROLE().who).some(t => t.name === p.name) || directsOf(ROLE().who).includes(p) || p.name === ROLE().who)).map(p => p.name).sort();
function pageMgr() {
  const m = mgrName(); const { ppl, bx } = scopeFor("mgr"); const R = insightsFor("mgr", ppl, bx);
  const subs = directsOf(m).filter(p => directsOf(p.name).length).map(p => [p.name, p.name + "'s team"]);
  const right = `${S.role === "admin" || S.role === "cxo" ? `<label class="persona">Manager ${sel(S.asMgr, MANAGERS(), v => { S.asMgr = v; S.scope = ""; }, "Manager")}</label>` : ""}<label class="persona">View ${sel(S.scope || "", [["", "My whole team"], ...subs], v => S.scope = v, "Team")}</label>`;
  const N = nudgesFor(ppl), names = new Set(ppl.map(p => p.name)), stuck = STUCK.filter(w => names.has(w.who) || names.has(w.on));
  const sec = {
    tabs: () => infoTabs(R, S.cxoTab),
    watch: () => `<div class="grid g21">${card("Watch-outs", "Your team by month · click a person for the reason and what to do", teamWatch(ppl, bx), { cls: "watchc" })}${visible("mgr", "nudges") ? nudgeCard(N) : ""}</div>`,
    nudges: () => "",
    stuck: () => fgrid(["stuck", "rules"], foldCard("stuck", HAS.stuck ? `Work stuck waiting on others · ${stuck.filter(w => w.days > 3).length} over 3 days` : "Work stuck waiting on others", !HAS.stuck ? "Not connected yet: needs GitHub or Asana" : stuck.length ? `Longest wait: ${Math.max(...stuck.map(w => w.days))} days · from GitHub and Asana` : "Nothing is waiting", () => HAS.stuck ? stuckTable(stuck, "mgrStuck", 5) : `<p class="empty">Nothing to show until GitHub or Asana is connected.</p>`), foldCard("rules", `Standard auto-nudges · ${nudgeRules().filter(r => r.on).length} on`, "Clear criteria · edit in Admin · emails are not sent automatically yet", () => `<div class="rules">${nudgeRules().filter(r => r.on).map(r => `<div><b class="sm">${esc(r.n)}</b><span class="xs muted">${esc(r.c)} → ${esc(r.to)} · ${esc(r.f)}</span></div>`).join("")}</div>`)),
    orgview: () => orgFold("team", "Team view", "9-box, criticality and flight risk", ppl, bx, ["nine", "crit", "flight"]),
    team: () => foldCard("people", `My team · ${ppl.length}`, "Sort, filter, or click a row for the employee page", () => STATUS_LEGEND() + peopleTable(ppl, { key: "mgrTeam", project: true, limit: 8 }), "", [["r", "Red"], ["a", "Amber"], ["g", "Green"], ["n", "Not set"]].map(([k, n]) => [ppl.filter(p => ragOf(p) === k).length, n, k]).filter(([c, , k]) => c || k !== "n").map(([c, n, k]) => [`${c} ${n}`, k === "n" ? "" : k])),
  };
  return hdr(`Manager Compass · ${esc(m)} · ${bx.length === 1 ? esc(bx[0].n) : bx.length + " boxes"}`, headline(R), "The same structure as the CXO Compass, one level deeper, with nudges and automatic follow-ups.", right) + ordered("mgr").map(k => sec[k] ? sec[k]() : "").join("");
}

/* ---------- HRBP: action plan, automations, drafts, connects, escalations ---------- */
function planFor(h) {
  const bx = boxesOfHrbp(h), ppl = PEOPLE.filter(p => bx.some(b => b.id === p.box) && !isTop(p)), out = [], add = o => { const id = [h, o.type, o.what, o.owner].join(":"), e = S.planDue[id]; out.push({ id, hrbp: h, ...o, due: e ? new Date(e.due) : o.due }); };
  queueItems(ppl, bx, h).slice(0, 5).forEach((q, i) => add({ type: "Intervention", what: q.t, why: q.why || "", owner: q.p ? `${h} with ${q.p.mgr}` : h, due: addD(3 + i * 3), p: q.p, q }));
  STAGES.forEach(([id, n]) => { const s = stageInfo(id, ppl, bx); if (s.over.length) add({ type: "Action", what: `Clear ${s.over.length} overdue ${n.toLowerCase()} touchpoint${s.over.length === 1 ? "" : "s"}`, why: "SLA missed", owner: h, due: addD(2) }); });
  CONNECTS.filter(c => c.hrbp === h).forEach(c => c.acts.forEach(a => add({ type: "Action", what: a.t, why: `From the connect with ${c.with}`, owner: a.owner, due: a.due })));
  S.mom.filter(c => c.hrbp === h).forEach(c => c.acts.forEach(a => add({ type: "Action", what: a.t, why: `From the connect with ${c.with}`, owner: a.owner, due: new Date(a.due) })));
  bx.filter(b => PSYCH[b.id] < 55).forEach(b => add({ type: "Initiative", what: `Psychological-safety pulse and manager workshop in ${b.n}`, why: `Survey ${PSYCH[b.id]}% favourable`, owner: `${h} with ${b.owner}`, due: addD(30) }));
  bx.filter(b => membersOf(b.id).filter(p => p.over >= 3).length >= 2).forEach(b => add({ type: "Initiative", what: `Workload review and rebalance plan for ${b.n}`, why: "Several people on after-hours load", owner: `${b.owner} with ${h}`, due: addD(21) }));
  bx.filter(b => pct(membersOf(b.id).filter(p => p.recog > 180).length, membersOf(b.id).length) >= 30).forEach(b => add({ type: "Initiative", what: `Monthly recognition rhythm in ${b.n}`, why: "Many people not recognised in 6 months", owner: b.owner, due: addD(30) }));
  return out;
}
const PLANST = ["Not started", "In progress", "Done", "Blocked"];
function planTable(rows, key, showH) {
  return stable(key, rows, [
    ...(showH ? [{ k: "h", h: "HRBP", v: r => esc(r.hrbp), f: r => r.hrbp }] : []),
    { k: "type", h: "Type", v: r => chip(r.type, r.type === "Intervention" ? "r" : r.type === "Initiative" ? "v" : "b"), f: r => r.type },
    { k: "what", h: "What", v: r => `<b class="sm">${esc(r.what)}</b>${r.why ? `<div class="xs faint">${esc(r.why)}</div>` : ""}` },
    { k: "owner", h: "Responsibility", v: r => `<span class="sm">${esc(r.owner)}</span>` },
    { k: "due", h: "Timeline", v: r => fmtD(r.due), s: r => r.due.getTime() },
    { k: "st", h: "Status", v: r => sel(S.planSt[r.id] || "Not started", PLANST, v => { S.planSt[r.id] = v; persist(); audit(`Plan: ${r.what} → ${v}`); }, "Status"), f: r => S.planSt[r.id] || "Not started" },
  ], { text: r => r.what + r.owner });
}
function draftMail(to, subj, body, sendNow) { const ol = sendNow && openMail(to, subj, body), blk = sendNow && !ol; sendNow = ol; const d = { ol, id: "D" + Date.now() + Math.floor(Math.random() * 99), to, subj, body, by: ROLE().who, at: fmtD(TODAY), st: sendNow ? "Sent" : "Awaiting approval" }; S.outbox.unshift(d); persist(); audit(`${sendNow ? "Email opened in Outlook" : "Draft created"}: ${subj} → ${to}`); toast(ol ? "Opened in Outlook. Press Send there." : blk ? "Outlook was blocked. Draft kept, nothing sent." : "Draft saved · waiting for your approval"); render(); }
function outboxList(h) {
  const L = S.outbox.filter(d => !h || d.by === h);
  if (!L.length) return `<p class="empty">No drafts.</p>`;
  return `<div class="obx">${L.slice(0, 12).map(d => `<div class="ob ${d.st === "Sent" ? "sent" : ""}"><div class="ob-h"><div><b class="sm">${esc(d.subj)}</b><div class="xs faint">To ${esc(d.to)} · ${esc(d.at)} · ${esc(d.by)}</div></div>${d.st === "Sent" ? chip("Opened in Outlook", "g") : chip("Awaiting approval", "a")}</div>
    ${d.st === "Sent" ? "" : `<textarea class="ta" ${(() => { const i = H.length; H.push(e => { d.body = e.target.value; persist(); }); return `data-blur="${i}"`; })()}>${esc(d.body)}</textarea><div class="ob-a">${S.role === "hrbp" || S.role === "admin" ? `<button class="btn sm" ${on(() => { if (!openMail(d.to, d.subj, d.body)) return; d.st = "Sent"; d.ol = 1; persist(); audit("Approved, opened in Outlook: " + d.subj); toast("Opened in Outlook. Press Send there."); render(); })}>Approve & open in Outlook</button>` : `<span class="xs faint">Waiting for the HRBP to approve</span>`}<button class="btn ghost sm" ${on(() => { S.outbox = S.outbox.filter(x => x !== d); persist(); render(); })}>Discard</button></div>`}</div>`).join("")}</div>`;
}
function autoPanel(h) {
  const bx = boxesOfHrbp(h), ids = new Set(bx.map(b => b.id)), I_ = INTERNS.filter(i => ids.has(i.box) || S.role === "admin");
  const ppl = PEOPLE.filter(p => ids.has(p.box) && !isTop(p));
  const counts = { stuck: STUCK.filter(w => ids.has(w.box) && w.days > 3).length, leave: ppl.filter(p => p.leave > 180).length, recog: ppl.filter(p => p.recog > 180 && cur(p) >= 3).length, over: ppl.filter(p => p.over >= 3).length, nj: ppl.filter(p => p.ramp === "behind" || p.connected === false).length, midci: ppl.filter(p => p.midci === false).length, goal: ppl.filter(p => p.goalOn.H2 === false).length, rev: ppl.filter(p => p.revOn.H2 === false).length, fr: ppl.filter(p => (p.crit || isHipo(p)) && flight(p) === "High").length, intern: I_.filter(i => (S.autoSt[i.id] ?? i.step) < 3).length };
  return `<div class="sec-t">Intern to FTE conversion</div><div class="tblwrap"><table class="tbl"><thead><tr><th>Intern</th><th>Box · manager</th><th>Internship ends</th><th>Progress</th><th>Next automatic step</th><th></th></tr></thead><tbody>${I_.map(i => { const st = S.autoSt[i.id] ?? i.step; return `<tr><td><b class="sm">${esc(i.name)}</b></td><td class="sm">${esc(boxOf(i.box).n)} · ${esc(i.mgr)}</td><td class="sm">${fmtD(i.ends)}</td><td><span class="steps">${ISTEP.map((s, k) => `<i class="${k <= st ? "on" : ""}" title="${esc(s)}"></i>`).join("")}</span><div class="xs faint">${esc(ISTEP[st])}</div></td><td class="xs">${st === 0 ? `Reminder to ${esc(i.mgr)} in 2 days if no reply` : st === 1 ? "Email to HR Operations with the confirmation" : st === 2 ? "HR Operations issues the offer letter" : "Done"}</td><td>${st < 3 ? `<button class="btn ghost sm" ${on(() => { S.autoSt[i.id] = st + 1; persist(); audit(`${i.name}: ${ISTEP[st + 1]}`); toast(ISTEP[st + 1]); render(); })}>Mark next step</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>
    ${I_.length ? "" : `<p class="empty">No interns recorded yet.</p>`}<div class="sec-t" style="margin-top:14px">Nudges due this week</div><div class="rules">${nudgeRules().filter(r => r.on).map(r => `<div><span><b class="sm">${esc(r.n)}</b><span class="xs muted"> · ${esc(r.c)} → ${esc(r.to)}</span></span><b class="${counts[r.id] ? "late" : "faint"}">${counts[r.id] || 0} due</b></div>`).join("")}</div>`;
}
function connectsPanel(h) {
  const C = [...CONNECTS.filter(c => c.hrbp === h), ...S.mom.filter(m => typeof m === "object" && m.hrbp === h)];
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Connect with (L5+)</th><th>Box</th><th>Date</th><th>Minutes</th><th>Actions</th><th>Minutes email</th></tr></thead><tbody>${C.length ? "" : `<tr><td colspan="6" class="empty">No connects logged yet.</td></tr>`}${C.map(c => { const d = S.outbox.find(x => x.mom === c.id); const sent = c.st === "Sent" || (d && d.st === "Sent"); return `<tr><td><b class="sm">${esc(c.with)}</b></td><td class="sm">${esc(boxOf(c.box).n)}</td><td class="sm">${fmtD(c.date)}</td><td class="sm">${esc(c.notes)}</td><td class="xs">${c.acts.map(a => `${esc(a.t)} · ${esc(a.owner)}`).join("<br>")}</td><td>${sent ? chip("Opened in Outlook", "g") : chip("Draft · approve below", "a")}</td></tr>`; }).join("")}</tbody></table></div><button class="btn sm" style="margin-top:10px" ${on(() => { S.modal = { type: "mom", h }; render(); })}>${ic("plus", 13)}Add minutes of a connect</button>`;
}
function escalate(about) { S.modal = { type: "esc", about: about || "" }; render(); }
function escList(h) { const E = S.esc.filter(e => !h || e.by === h); return E.length ? `<div class="rows">${E.map(e => `<div><span><b class="sm">${esc(e.what)}</b><div class="xs faint">${esc(e.about)} · by ${esc(e.by)} → ${esc(e.to)} · ${esc(e.at)}</div></span>${e.st === "Resolved" ? chip("Resolved", "g") : `<button class="btn ghost sm" ${on(() => { e.st = "Resolved"; persist(); render(); })}>Resolve</button>`}</div>`).join("")}</div>` : `<p class="empty">No open escalations.</p>`; }

function pageHRBP() {
  const h = hrbpName(); const { ppl, bx } = scopeFor("hrbp"); const R = insightsFor("hrbp", ppl, bx);
  const right = `${S.role === "admin" ? `<label class="persona">HRBP ${sel(S.asHrbp, HRBPS, v => { S.asHrbp = v; S.scope = ""; }, "HRBP")}</label>` : ""}<label class="persona">Box ${sel(S.scope || "", [["", "All my boxes"], ...boxesOfHrbp(h).map(b => [b.id, b.n])], v => S.scope = v, "Box")}</label><button class="btn sm esc" ${on(() => escalate())}>${ic("bell", 13)}Escalate now</button>`;
  const Q = asBefore(() => queueItems(ppl, bx, h));
  const sec = {
    tabs: () => infoTabs(R, S.cxoTab),
    journey: () => card("Employee lifecycle", "Hover a stage for its name and status · click for the detail page", journey(ppl, bx)),
    plan: () => planCards(h),
    queue: () => card(`Intervention queue · ${Q.filter(q => !doneKey(q.id, q.log)).length}`, "Your ranked to-do list, person by person. A risk pattern becomes an item here once it needs you.", queueList(Q, S.x.qAll ? 999 : 3)),
    outbox: () => { const nd = S.outbox.filter(d => d.by === h && d.st !== "Sent").length, ne = S.esc.filter(e => e.by === h && e.st !== "Resolved").length; return fgrid(["drafts", "myesc"], foldCard("drafts", `Drafts awaiting your approval · ${nd}`, "Nothing is sent until you approve it", () => outboxList(h)), foldCard("myesc", `My escalations · ${ne} open`, "Saved in this browser, also listed in the tracker", () => escList(h))); },
    auto: () => foldCard("auto", "Process automations", "Intern to FTE conversion and who meets each nudge rule today · emails are not sent automatically yet", () => autoPanel(h)),
    connects: () => foldCard("conn", `Connects with L5+ managers and box owners · ${CONNECTS.filter(c => c.hrbp === h).length + S.mom.filter(m => typeof m === "object" && m.hrbp === h).length}`, "Minutes and actions from each connect", () => connectsPanel(h)),
    heat: () => card("Where to spend time · by box owner", "Suggested hours a week with each box owner, from the scores in the row. 8h (one working day) is the most it suggests for one box owner.", ownerHeat(bx)),
    portfolio: () => orgFold("port", "Portfolio map", "Boxes, flight risk, 9-box and criticality", ppl, bx, ["box", "flight", "nine", "crit"]),
  };
  return hdr(`HRBP Compass · ${esc(h)}`, headline(R), "Your checkpoint: what is slipping, what was overlooked, what is in the risk zone.", right) + ordered("hrbp").map(k => sec[k] ? sec[k]() : "").join("");
}

/* ---------- lifecycle stages: data and tabs ---------- */
const OSTEPS = [["d1w", "Day-1 welcome", 0], ["bud", "Buddy (day 1)", 0], ["mc1", "Manager connect (day 1)", 0], ["p90", "90-day plan (week 1)", 7], ["g90", "90-day goals (week 1)", 7], ["w1", "1-week connect", 7], ["c30", "30-day connect", 30], ["c60", "60-day connect", 60], ["c90", "90-day connect", 90]];
const onbOf = () => Object.fromEntries(OSTEPS.map(([id]) => [id, "na"])); // onboarding steps are not recorded yet
const RTL = () => PEOPLE.filter(p => p.leave < 20);
function stageInfo(id, ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), names = new Set(ppl.map(p => p.name)), ex = EXITS.filter(e => ids.has(e.box));
  const L = LOGS.filter(l => { const t = TP.find(t => t.id === l.tp); return t && t.st === id && (names.has(l.emp) || l.conf || l.emp.includes("(exited)")) && bx.some(b => b.hrbp === l.hrbp); });
  const over = L.filter(l => tstat(l) === "overdue"), critOver = over.filter(l => TP.find(t => t.id === l.tp).c === "C");
  const W = [], G = []; const w = (t, n, pr, tab) => { if (n) W.push({ t, n, pr, tab }); }, g = (t, n, tab) => G.push({ t, n, tab });
  const joiners = ppl.filter(p => p.joined < 120), ks = ppl.filter(p => p.crit || isHipo(p));
  if (id === "onb") { const sen = ONB_SENIOR.filter(s => ids.has(s.box)); w("L6+ hires with a missed step", sen.filter(s => Object.values(onbOf(s)).includes("miss")).length, "P0", "senior"); w("Joiners behind ramp or not connected", joiners.filter(p => p.ramp === "behind" || p.connected === false).length, "P0", "risk"); w("Missed day-1 or week-1 steps", joiners.filter(p => ["d1w", "bud", "mc1", "p90", "g90", "w1"].some(k => onbOf(p)[k] === "miss")).length, "P1", "week1"); g("Joiners in their first 120 days", joiners.length, "week1"); }
  if (id === "perf") { w("Critical / HiPo without a growth plan", ks.filter(p => !p.growthPlan && p.crit).length, "P0", "ks"); w("Mid-cycle check-ins pending", ppl.filter(p => p.midci === false).length, "P1", "midci"); w("Reviews not closed on time (H2)", ppl.filter(p => p.revOn.H2 === false).length, "P1", "review"); w("Goals not set on time (H2)", ppl.filter(p => p.goalOn.H2 === false).length, "P1", "goals"); w("Open performance grievances", GRIEV.filter(x => ids.has(x.box) && x.st !== "Closed · rating upheld").length, "P0", "griev"); g("Promotions this year", ppl.filter(p => p.promoted).length, "promo"); g("HiPos", ppl.filter(isHipo).length, "ks"); }
  if (id === "eng") { w("Leave not taken in 6 months", ppl.filter(p => p.leave > 180).length, "P0", "emp"); w("Wellbeing flags", ppl.filter(p => p.health).length, "P0", "emp"); w("Managers on heavy load", ppl.filter(p => reportsOf(p.name).length && (p.over >= 3 || p.leave > 180)).length, "P1", "mgr"); w("Low psychological safety boxes", bx.filter(b => PSYCH[b.id] < 55).length, "P1", "survey");  }
  if (id === "rew") { w("HiPos underpaid or not promoted", ppl.filter(p => isHipo(p) && (p.promoM >= 24 || p.compa < .9)).length, "P0", "ks"); w("Quiet exits (increment letter)", ppl.filter(p => p.incDl).length, "P0", "quiet"); w("Not recognised in 6 months", ppl.filter(p => p.recog > 180).length, "P1", "recog"); }
  if (id === "conn") { if (S.tcon.length) w("HiPo / critical people without a connect", ks.filter(p => !S.tcon.some(t => t.emp === p.name)).length, "P1", "ks"); w("Minutes waiting for approval", S.outbox.filter(d => d.mom && d.st !== "Sent").length || CONNECTS.filter(c => bx.some(b => b.hrbp === c.hrbp) && c.st === "Draft").length, "P1", "mgc"); w("Critical cases past SLA", critOver.length, "P0", "tp"); if (S.tcon.length) g("Connects logged", S.tcon.length, "ks"); }
  if (id === "exit") { w("HiPo or critical exits", ex.filter(e => e.hipo || e.crit).length, "P0", "ks");  w("Boxes with ATLs", ATL.filter(a => ids.has(a.box)).length, "P1", "atl"); g("Exits recorded in 12 months", ex.length, "themes"); }
  if (over.length) w("Touchpoints overdue", over.length, critOver.length ? "P0" : "P1", "tp");
  if (HAS.logs) g("Touchpoints closed on time", L.filter(l => tstat(l) === "ontime").length, "tp");
  const score = W.reduce((a, x) => a + (x.pr === "P0" ? 3 : x.pr === "P1" ? 2 : 1), 0);
  const src = { onb: HAS.ramp || HAS.onb, perf: true, eng: HAS.load || HAS.psych, rew: HAS.compa || HAS.promo || HAS.recog || HAS.incDl, conn: HAS.logs || S.tcon.length || S.mom.length, exit: true }[id];
  if (!src && !W.length) return { id, nd: true, rag: "n", wrong: W, right: G, logs: L, over };
  return { id, rag: critOver.length || score >= 9 ? "r" : score >= 5 ? "a" : "g", wrong: W, right: G, logs: L, over };
}
function journey(ppl, bx) {
  const st = STAGES.map(([id, n, e]) => ({ id, n, e, ...stageInfo(id, ppl, bx) }));
  return `<div class="journey">${st.map((s, i) => `<button class="jn r-${s.rag}" ${on(() => { openStage(s.id); })} ${stageTip(s)} aria-label="${esc(s.n)}"><span class="je" title="${esc(s.n)}">${s.e}</span><b>${s.n}</b><span class="js">${s.wrong.length ? `${s.wrong.reduce((a, w) => a + w.n, 0)} to look at` : s.nd ? "Not connected" : "All clear"}</span></button>${i < st.length - 1 ? `<span class="jline r-${s.rag}"></span>` : ""}`).join("")}</div>`;
}
const nudgeBtns = (p, kinds) => kinds.map(k => `<button class="btn ghost sm" ${on(() => compose(nudgeMsg(p, k)))}>${k === "leave" ? "Nudge manager" : k === "emp" ? "Nudge employee" : k === "recog" ? "Nudge manager to recognise" : "Nudge"}</button>`).join("");
function stageTabs(id, ppl, bx) {
  const ids = new Set(bx.map(b => b.id)), ex = EXITS.filter(e => ids.has(e.box)), ks = ppl.filter(p => p.crit || isHipo(p)), joiners = ppl.filter(p => p.joined < 120), h = hrbpName();
  const L = stageInfo(id, ppl, bx).logs, K = "st:" + id;
  const ksT = (extra) => ({ id: "ks", n: "HiPo & critical talent", top: true, body: () => STATUS_LEGEND() + peopleTable(ks, { key: K + "ks" }) + (extra ? extra() : "") });
  const tp = { id: "tp", n: "Touchpoints", body: () => logTable(L, K + "tp") };
  const ostep = list => `<div class="tblwrap"><table class="tbl"><thead><tr><th>Joiner</th><th>Box · manager</th><th>Day</th>${OSTEPS.map(s => `<th class="xs">${s[1]}</th>`).join("")}<th></th></tr></thead><tbody>${list.map(j => { const o = onbOf(j), p = P_(j.name); return `<tr><td>${p ? `<a class="plink" ${on(() => profile(p))}>${esc(j.name)}</a>` : `<b class="sm">${esc(j.name)}</b>`}<div class="xs faint">${j.level} · ${esc(j.title)}</div></td><td class="sm">${esc(boxOf(j.box).n)} · ${esc(p ? p.mgr : boxOf(j.box).owner)}</td><td>${j.joined}</td>${OSTEPS.map(s => `<td>${o[s[0]] === "done" ? `<span class="ok">✓</span>` : o[s[0]] === "miss" ? `<span class="miss" title="Missed">✕</span>` : `<span class="faint">·</span>`}</td>`).join("")}<td>${Object.values(o).includes("miss") ? `<button class="btn ghost sm" ${on(() => compose(stepMsg(j, p)))}>Nudge manager</button>` : ""}</td></tr>`; }).join("")}${list.length ? "" : `<tr><td colspan="13" class="empty">No one in this group right now.</td></tr>`}</tbody></table></div><p class="xs faint" style="margin-top:6px">Onboarding steps are not recorded in the database yet, so every step shows as ·</p>`;
  if (id === "onb") return [
    { id: "senior", n: "L6+ hires", top: true, body: () => `<p class="sm muted" style="margin-bottom:8px">Senior hires are high priority: every step is checked and missed steps are nudged the same day.</p>` + ostep(ONB_SENIOR.filter(s => ids.has(s.box) || S.role === "admin")) },
    { id: "week1", n: "Day 1 & first week", body: () => ostep(joiners) },
    { id: "risk", n: "Joiners at risk", body: () => peopleTable(joiners.filter(p => p.ramp === "behind" || p.connected === false), { key: K + "risk" }) },
    { id: "intern", n: "Intern to FTE", body: () => autoPanel(h) }, tp];
  if (id === "perf") { const cal = CALIB.filter(c => ids.has(c.box)), e2 = E2P_HIST.filter(e => ids.has(e.box) || S.role === "admin"), done = e2.filter(e => e.out !== "In progress"), abs = done.filter(e => e.out.startsWith("Absorbed"));
    const pctBox = f => `<div class="tblwrap"><table class="tbl"><thead><tr><th>Box</th><th>Box owner</th><th>H1</th><th>H2</th><th>Late (H2)</th></tr></thead><tbody>${bx.map(b => { const m = membersOf(b.id); return `<tr class="click" ${clk(() => drill(b.n, "Late in H2", m.filter(p => f(p).H2 === false)))}><td><b class="sm">${esc(b.n)}</b></td><td class="sm">${esc(b.owner)}</td><td>–</td><td>–</td><td>–</td></tr>`; }).join("")}</tbody></table></div>`;
    return [ksT(() => `<div class="sec-t" style="margin-top:14px">Career paths and connects</div><div class="tblwrap"><table class="tbl"><thead><tr><th>Employee</th><th>Growth plan</th><th>Last HRBP connect</th></tr></thead><tbody>${ks.map(p => { const t = [...TALENTCON, ...S.tcon].filter(x => x.emp === p.name).pop(); return `<tr class="click" ${clk(() => profile(p))}><td>${pname(p)}</td><td class="sm">${p.growthPlan ? esc(p.growthPlan) : p.crit ? `<span class="late">No career path on record</span>` : "–"}</td><td class="sm">${t ? `${fmtD(t.date)} · ${t.conf ? `${ic("lock", 11)} confidential` : esc(t.inputs)}` : `<span class="faint">None logged</span>`}</td></tr>`; }).join("")}</tbody></table></div>`),
      { id: "goals", n: "Goal setting & quality", body: () => pctBox(p => p.goalOn) + `<p class="empty">Goal-setting status is not connected yet.</p>` },
      { id: "midci", n: "Mid-cycle check-ins", body: () => HAS.midci ? peopleTable(ppl.filter(p => p.midci === false), { key: K + "mid", title: "Check-in pending", extra: MIDCI_COLS }) : `<p class="empty">Mid-cycle check-in status is not connected yet.</p>` },
      { id: "review", n: "Vriddhi review closure", body: () => pctBox(p => p.revOn) + `<div class="sec-t" style="margin-top:12px">Vriddhi report to box owner</div><div class="rows">${bx.map(b => `<div><span class="sm">${esc(b.n)} · ${esc(b.owner)}</span><span class="acts"><button class="btn ghost sm" ${on(() => { S.modal = { type: "vrep", id: b.id }; render(); })}>View report</button><button class="btn ghost sm" ${on(() => draftMail(b.owner, `Vriddhi report: ${b.n}`, vrepMail(b)))}>Draft report email</button></span></div>`).join("")}</div>` },
      { id: "cal", n: "Calibration analysis", body: () => `<div class="tblwrap"><table class="tbl"><thead><tr><th>Box</th><th>Before calibration (1→5)</th><th>After calibration (1→5)</th><th>Ratings moved</th></tr></thead><tbody>${cal.map(c => `<tr class="click" ${clk(() => { S.modal = { type: "vrep", id: c.box, cal: 1 }; render(); })}><td><b class="sm">${esc(boxOf(c.box).n)}</b></td><td>${distBar(c.pre)}</td><td>${distBar(c.post)}</td><td>${c.moved}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">Calibration data is not connected yet.</td></tr>`}</tbody></table></div>` },
      { id: "promo", n: "Promotions", body: () => peopleTable(ppl.filter(p => p.promoted), { key: K + "promo", extra: PROMO_COLS }) },
      { id: "griev", n: "Performance grievances", body: () => `<div class="rows">${GRIEV.filter(g => ids.has(g.box) || S.role === "admin").map(g => `<div><span><b class="sm">${esc(g.emp)}</b><div class="xs faint">${esc(boxOf(g.box).n)} · raised ${fmtD(g.raised)}</div></span>${chip(g.st, g.st.startsWith("Closed") ? "g" : "a")}</div>`).join("") || `<p class="empty">None.</p>`}</div>` },
      { id: "e2p", n: "E2P & conversion", body: () => `<div class="grid g3">${kpi("Absorbed back after E2P", pctT(pct(abs.length, done.length)), `${abs.length} of ${done.length} completed E2Ps`, "g", () => { })}${kpi("Exited after E2P", done.length - abs.length, "In the last 2 years", "a", () => { })}${kpi("In progress", e2.length - done.length, "Open E2Ps", "b", () => { })}</div><div class="tblwrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Employee</th><th>Box</th><th>Started</th><th>Outcome</th></tr></thead><tbody>${e2.length ? "" : `<tr><td colspan="4" class="empty">E2P history is not recorded yet.</td></tr>`}${e2.map(e => `<tr><td><b class="sm">${esc(e.name)}</b></td><td class="sm">${esc(boxOf(e.box).n)}</td><td class="sm">${fmtD(e.start)}</td><td>${chip(e.out, e.out.startsWith("Absorbed") ? "g" : e.out === "Exited" ? "r" : "b")}</td></tr>`).join("")}</tbody></table></div>` }, tp]; }
  if (id === "eng") { const mg = ppl.filter(p => reportsOf(p.name).length || lvlN(p.level) >= 5), em = ppl.filter(p => !mg.includes(p));
    const engT = (list, k) => stable(K + k, list, [{ k: "n", h: "Employee", v: p => pname(p), s: p => p.name }, { k: "box", h: "Box", v: p => esc(boxOf(p.box).n), f: p => boxOf(p.box).n }, { k: "own", h: "Box owner", v: p => esc(ownerOf(p)) }, { k: "lv", h: "Last leave", v: p => `<span class="${p.leave > 180 ? "late" : ""}">${known(p.leave) ? Math.round(p.leave / 30) + " months ago" : "–"}</span>`, s: p => -p.leave, f: p => !known(p.leave) ? "Not connected" : p.leave > 180 ? "No leave in 6 months" : "Took leave" }, { k: "ov", h: "After-hours", v: p => p.over >= 3 ? `<span class="late">${p.over} weeks</span>` : known(p.over) ? "Normal" : "–", f: p => p.over >= 3 ? "Overloaded" : known(p.over) ? "Normal" : "Not connected" }, { k: "rc", h: "Last recognised", v: p => ago(p.recog), s: p => -p.recog }, { k: "wb", h: "Wellbeing", v: p => p.health ? `${ic("lock", 11)} Flag (HRBP only)` : "–" }, { k: "a", h: "Action", v: p => `${p.leave > 180 ? nudgeBtns(p, ["leave", "emp"]) : ""}${p.recog > 180 ? nudgeBtns(p, ["recog"]) : ""}` }], { row: profile, text: p => p.name });
    return [ksT(), { id: "mgr", n: "Managers & box owners", body: () => engT(mg, "mg") }, { id: "emp", n: "Employees", body: () => engT(em, "em") },
      { id: "rtl", n: "Return from personal emergency leave", body: () => `<div class="rows">${RTL().map(p => `<div><span>${pname(p)}<div class="xs faint">Returned ${p.leave} days ago · re-integration plan with ${esc(p.mgr)}</div></span>${p.leave > 7 ? chip("Connect done", "g") : `<button class="btn ghost sm" ${on(() => draftMail(p.mgr, `Welcome back plan for ${p.name}`, `Hi ${first(p.mgr)},\n\n${p.name} is back from personal emergency leave. Let's agree a gentle re-integration plan this week.`))}>Plan connect</button>`}</div>`).join("") || `<p class="empty">Leave data is not connected yet.</p>`}</div>` },
      { id: "survey", n: "Survey & psychological safety", body: () => HAS.psych ? boxTable(bx.filter(b => PSYCH[b.id] < 65)) : `<p class="empty">Survey scores are not connected yet.</p>` }, tp]; }
  if (id === "rew") return [ksT(), { id: "pay", n: "Pay vs. band", body: () => HAS.compa ? peopleTable(ppl.filter(p => p.compa < .9), { key: K + "pay", title: "Under 90% of band" }) : `<p class="empty">Pay vs. band is not connected yet.</p>` }, { id: "recog", n: "Recognition", body: () => !HAS.recog ? `<p class="empty">Praise data is not connected yet.</p>` : stable(K + "rc", ppl.filter(p => p.recog > 180), [{ k: "n", h: "Employee", v: p => pname(p) }, { k: "box", h: "Box", v: p => esc(boxOf(p.box).n), f: p => boxOf(p.box).n }, { k: "own", h: "Box owner", v: p => esc(ownerOf(p)) }, { k: "r", h: "Last recognised", v: p => ago(p.recog), s: p => -p.recog }, { k: "a", h: "Action", v: p => nudgeBtns(p, ["recog"]) }], { row: profile }) }, { id: "quiet", n: "Quiet exits (HRBP only)", body: () => HAS.incDl ? peopleTable(ppl.filter(p => p.incDl), { key: K + "q" }) : `<p class="empty">Document logs are not connected yet.</p>` }, tp];
  if (id === "conn") { const TC = [...TALENTCON, ...S.tcon].filter(t => bx.some(b => b.hrbp === t.hrbp) || S.role === "admin");
    return [{ id: "ks", n: "HiPo & critical connects", top: true, body: () => `<div class="tblwrap"><table class="tbl"><thead><tr><th>Employee</th><th>Date</th><th>Inputs from the conversation</th><th>Actionables</th><th>Visibility</th></tr></thead><tbody>${TC.map(t => { const p = P_(t.emp); return `<tr><td>${p ? `<a class="plink" ${on(() => profile(p))}>${esc(t.emp)}</a>` : esc(t.emp)}${p ? `<div class="tags">${tagChips(p)}</div>` : ""}</td><td class="sm">${fmtD(t.date)}</td><td class="sm">${esc(t.inputs)}</td><td class="sm">${esc(t.acts)}</td><td>${t.conf ? chip("Confidential", "v") : chip("Shared", "b")}</td></tr>`; }).join("") || `<tr><td colspan="5" class="empty">No connects logged yet.</td></tr>`}</tbody></table></div><p class="xs faint" style="margin-top:6px">Connect notes are saved in this browser only. Confidential notes stay with the HRBP and never reach the Manager or CXO Compass.</p><button class="btn sm" style="margin-top:10px" ${on(() => { S.modal = { type: "tcon" }; render(); })}>${ic("plus", 13)}Add connect notes</button>` },
      { id: "mgc", n: "L5+ manager connects & minutes", body: () => connectsPanel(h) + `<div class="sec-t" style="margin-top:14px">Drafts awaiting approval</div>` + outboxList(h) },
      { id: "mch", n: "Manager changes & transfers", body: () => peopleTable(ppl.filter(p => (p.mgrChg != null && p.mgrChg <= 120) || p.prevBox), { key: K + "mch" }) },
      { id: "griev", n: "Grievances & POSH", body: () => `<p class="sm muted">Cases are confidential; only counts and SLA status are shown.</p>` + logTable(L.filter(l => ["gack", "gres", "posh"].includes(l.tp)), K + "g") }, tp]; }
  if (id === "exit") return [{ id: "ks", n: "HiPo & critical talent", top: true, body: () => exitTable(ex.filter(e => e.hipo || e.crit)) + `<div class="sec-t" style="margin-top:14px">Still with us, at High flight risk</div>` + peopleTable(ks.filter(p => flight(p) === "High"), { key: K + "ksh" }) },
    { id: "themes", n: "Exits & themes", body: () => exitTable(ex) },
    { id: "surprise", n: "No-surprise exits", body: () => `<p class="empty">Whether an exit was flagged beforehand is not recorded yet.</p><div class="tblwrap"><table class="tbl"><thead><tr><th>Name</th><th>Box</th><th>Left</th><th>Flagged before exit?</th></tr></thead><tbody>${ex.map(e => `<tr><td><b class="sm">${esc(e.name)}</b></td><td class="sm">${esc(boxOf(e.box).n)}</td><td class="sm">${fmtD(e.when)}</td><td>–</td></tr>`).join("")}</tbody></table></div>` },
    { id: "atl", n: "Asked to leave (ATL)", body: () => patternBody(patternRows("hrbp", ppl, bx).find(r => r.atl) || { nd: "atl", means: "Asked to leave", atl: [], name: "ATL", act: "Team mood check", people: [] }, K) }, tp];
  return [tp];
}
const distBar = d => { const t = d.reduce((a, b) => a + b, 0) || 1, C = ["#F4B1AD", "#F7D39B", "#C9D6F2", "#9FDDBB", "#6FC79A"]; return `<span class="dist">${d.map((n, i) => n ? `<i style="width:${n / t * 100}%;background:${C[i]}" title="Rating ${i + 1}: ${n}">${n}</i>` : "").join("")}</span>`; };
function pageStage() {
  const { ppl, bx } = scopeFor("hrbp"); const st = STAGES.find(s => s[0] === S.stage) || STAGES[0]; const info = stageInfo(st[0], ppl, bx), tabs = stageTabs(st[0], ppl, bx);
  const k = "stg:" + st[0], cur_ = tabs.find(t => t.id === S.sub[k]) ? S.sub[k] : tabs[0].id, T_ = tabs.find(t => t.id === cur_);
  const goTab = id => { if (tabs.find(t => t.id === id)) { S.sub[k] = id; render(); } };
  return hdr(`<a class="lk" ${on(() => go("hrbp"))}>HRBP Compass</a> › Lifecycle stage`, `${st[2]} ${st[1]} ${ragChip(info.rag)}`, `${hrbpName()}'s portfolio`, `<div class="seg stseg">${STAGES.map(s => `<button class="${s[0] === st[0] ? "on" : ""}" ${on(() => { S.stage = s[0]; render(); })} ${stageTip({ n: s[1], ...stageInfo(s[0], ppl, bx) })} aria-label="${s[1]}"><span>${s[2]}</span><small>${s[1].split(" ")[0]}</small></button>`).join("")}</div><button class="btn sm esc" ${on(() => escalate(st[1]))}>${ic("bell", 13)}Escalate now</button>${backBtn()}`)
    + `<div class="grid g2">${card("Needs attention", "Click to open the detail", info.wrong.length ? `<div class="chiprow">${info.wrong.sort((a, b) => a.pr.localeCompare(b.pr)).map(w => `<button class="kchip ${w.pr === "P0" ? "r" : "a"}" ${on(() => goTab(w.tab))}><b>${w.n}</b>${esc(w.t)}</button>`).join("")}</div>` : `<p class="empty">Nothing slipping.</p>`)}${card("Going right", "Click to open the detail", `<div class="chiprow">${info.right.map(g => `<button class="kchip g" ${on(() => goTab(g.tab))}><b>${g.n}</b>${esc(g.t)}</button>`).join("")}</div>`)}</div>`
    + `<div class="subtabs">${tabs.map(t => `<button class="stab ${t.id === cur_ ? "on" : ""} ${t.top ? "top" : ""}" ${on(() => { S.sub[k] = t.id; render(); })}>${esc(t.n)}</button>`).join("")}</div>` + card(T_.n, T_.top ? "High priority · shown first" : "", T_.body());
}

/* ---------- Employee page ---------- */
function ratingChart(p) {
  const H_ = p.hist; if (!H_.length) return `<p class="empty">No ratings on record.</p>`; const W = 460, Ht = 168, x = i => 96 + i * (W - 124) / Math.max(1, H_.length - 1), y = r => 14 + (5 - r) * 30;
  const bands = [5, 4, 3, 2, 1].map(r => `<rect x="84" y="${y(r) - 15}" width="${W - 92}" height="30" fill="${["", "#FCE7E6", "#FDF1DC", "#EEF2FB", "#E3F5EA", "#D3EFDF"][r]}" opacity=".8"/><text x="80" y="${y(r) + 4}" text-anchor="end" font-size="10" fill="#7A849C">${r} ${RATE_N[r].split(" ")[0]}</text>`).join("");
  const pts = H_.map((h, i) => `${x(i)},${y(h.r)}`).join(" ");
  return `<svg class="rchart" viewBox="0 0 ${W} ${Ht + 22}" width="100%">${bands}<polyline points="${pts}" fill="none" stroke="#5B7BD8" stroke-width="2.5" stroke-linejoin="round"/>${H_.map((h, i) => `<g ${rateTip(p, h, i)}><circle cx="${x(i)}" cy="${y(h.r)}" r="13" fill="#fff" stroke="#5B7BD8" stroke-width="2.5"/><text x="${x(i)}" y="${y(h.r) + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2A3553">${rt(h.r)}</text><text x="${x(i)}" y="${Ht + 4}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#56617A">${h.cy}</text></g>`).join("")}</svg>`;
}
/* a manager who leads people but has no row of their own in the employee table */
function pageStub(p) {
  const mine = reportsOf(p.name), all = treeOf(p.name), owns = BOXES.filter(b => b.owner === p.name), m = P_(p.mgr);
  return hdr(crumb("Employee"), "", "", backBtn())
    + `<section class="card phero"><div class="ph-l">${av(p.name, "xl")}<div><h1>${esc(p.name)}</h1><p>${owns.length ? "Box owner · " + esc(owns.map(b => b.n).join(", ")) : "Manager"}</p><p class="sm muted">${m ? `Manager ${plink(m)} · ` : ""}${mine.length} direct reports · ${all.length} people in the full team</p></div></div>
      <div class="ph-act"><a class="btn ghost sm" href="${teamsLink(p.name)}" target="_blank" rel="noopener">${ic("chat", 14)}Connect</a><a class="btn ghost sm" href="${outlookLink(p.name)}" target="_blank" rel="noopener">${ic("cal", 14)}Schedule a connect</a></div></section>`
    + `<p class="sm muted">${esc(first(p.name))} is not in the employee table, so there is no rating, flight risk or 9-box position to show.</p>`
    + card(`${first(p.name)}'s reportees · ${mine.length}`, "Click a row for their page", peopleTable(mine, { key: "rep:" + p.id }));
}
function pagePerson() {
  const p = [...PEOPLE, ...STUBS].find(x => x.id === S.pid); if (!p) return "";
  if (p.stub) return pageStub(p);
  const role = prioKey(), cb = boxOf(p.box), pb = p.prevBox ? boxOf(p.prevBox) : null, fr = flight(p), k = segKey(p), mine = reportsOf(p.name), cm = S.comments[p.id] || [], mgr = P_(p.mgr), own = P_(cb.owner);
  const w = whyOf(p), on8 = w.out;
  const tile = (lab, val, note) => `<div class="stile"><span class="sl">${lab}</span><div class="sv">${val}</div>${note ? `<span class="sn">${note}</span>` : ""}</div>`;
  const cmb = combosOf(p).filter(c => prioOf(c.n, role) !== "Do not use");
  const succ = p.successors || [];
  return hdr(crumb("Employee"), "", "", backBtn())
    + `<section class="card phero"><div class="ph-l">${av(p.name, "xl")}<div><h1>${esc(p.name)} ${tagChips(p)}</h1><p>${esc(p.level)} · ${esc(p.title)}${p.title.includes(cb.n) ? "" : " · " + esc(cb.n)}</p>
        <p class="sm muted">Manager ${mgr ? plink(mgr) : esc(p.mgr)} · Box owner ${own && own !== p ? plink(own) : esc(cb.owner)} · ${known(p.tenure) ? p.tenure + " years with FieldAssist" : ""}${p.loc ? " · " + esc(p.loc) : ""}</p></div></div>
      <div class="ph-act"><a class="btn ghost sm" href="${teamsLink(p.name)}" target="_blank" rel="noopener">${ic("chat", 14)}Connect</a><a class="btn ghost sm" href="${teamsLink(p.name, `Hi ${first(p.name)}, thank you for `)}" target="_blank" rel="noopener">${ic("star", 14)}Recognise</a><button class="btn ghost sm" ${on(() => setFlight(p))}>${ic("flag", 14)}Set flight risk</button><a class="btn ghost sm" href="${outlookLink(p.name)}" target="_blank" rel="noopener" title="Opens a calendar invite">${ic("cal", 14)}Schedule a connect</a><button class="btn sm" ${on(() => actionThis(p.name, null, [p]))}>${ic("bolt", 14)}${actLabel()}</button></div></section>`
    + `<div class="stiles">${tile("Employee status", ragChip(ragOf(p)), ragOf(p) === "g" ? "On track" : ragOf(p) === "a" ? "Watch: load, leave or flight risk" : ragOf(p) === "n" ? "No status on record" : "Act now")}
      ${tile("Flight risk", chip(fr, toneOfFlight(fr)), S.ov[p.id]?.fr ? "Set manually · " + esc(S.ov[p.id].frWhy || "") : p.fr ? "Marked by the HRBP in the employee sheet" : known(p.risk) ? `Score ${p.risk} out of 100` : on8[0] ? "Main reason: " + esc(on8[0].d) : w.conf ? "Confidential signal (HRBP)" : "No leaving signals")}
      ${tile("Latest rating", `<b class="bigr ${rcls(cur(p))}">${rt(cur(p))}</b> <span class="sm">${rateN(cur(p))}</span>`, `${CY.now}${known(p.rat[2]) ? ` · ${cur(p) > p.rat[2] ? "up from" : cur(p) < p.rat[2] ? "down from" : "same as"} ${CY.prev} (${rt(p.rat[2])})` : ` · no ${CY.prev} rating`}`)}
      ${tile("9-box segment", d0.canEdit ? sel(k, (k === "NA" ? ["NA"] : []).concat(Object.keys(SEGN)).map(kk => [kk, segName(kk)]), v => askReason(`${p.name}'s 9-box segment → ${segName(v)}`, () => { const was = p.segSet; p.segSet = v; HOOK.setSegment(p.id, v).then(() => toast("9-box position saved")).catch(e => { p.segSet = was; render(); toast("Not saved: " + e.message); }); }), "9-box segment") : esc(segName(k)), [p.segSet ? "Placed by hand" : k === "NA" ? "No performance or potential rating yet" : segRule(k), d0.canEdit && "Changing it asks for a reason"].filter(Boolean).join(" · "))}
      ${tile("Work status", sel(workOf(p), ["Active", "Serving notice", "On long leave", "On E2P", "On sabbatical"], v => askReason(`${p.name}'s work status → ${v}`, () => { S.work[p.id] = v; }), "Work status"), "Saved in this browser · asks for a reason")}</div>`
    + `<div class="grid g2">${card("Flight risk · what is driving it", "Only the indicators that apply to this person", `${on8.length || w.conf ? `<div class="ind">${on8.map(s => `<div class="on"><span class="tick">!</span><span><b class="sm">${esc(s.d)}</b></span></div>`).join("")}${w.conf ? `<div class="on"><span class="tick">${ic("lock", 10)}</span><span class="sm">${w.conf} confidential indicator, visible to the HRBP</span></div>` : ""}</div>` : `<p class="sm muted">No leaving signals right now.</p>`}
        ${cmb.length ? `<div class="sec-t" style="margin-top:12px">Risk patterns</div>${cmb.map(c => `<div class="combo"><b>${esc(c.means)}</b><span class="xs">${esc(c.do)}</span></div>`).join("")}` : ""}`)}
      ${card("Growth, pay and recognition", "", `<div class="kv4">
        <div ${payTip(p)}><span>Pay vs. band ⓘ</span><b class="${p.compa < .9 ? "late" : ""}">${band(p.compa)}</b><span class="xs faint">${known(p.compa) ? "of band midpoint" : "not connected yet"}</span></div>
        <div><span>Months since promotion</span><b>${known(p.promoM) ? p.promoM : "–"}</b></div><div><span>E2P in the last 2 years</span><b>${p.e2p ? esc(p.e2p) : "–"}</b></div>
        <div><span>Last recognised</span><b class="${p.recog > 180 ? "late" : ""}">${ago(p.recog)}</b></div><div><span>Last leave</span><b class="${p.leave > 180 ? "late" : ""}">${ago(p.leave)}</b></div><div><span>Potential</span><b>${known(p.potN) ? { H: "High", M: "Medium", L: "Low" }[kekaPot(p)] : "Not recorded"} · ${rt(p.potN)}</b></div></div>
        ${p.crit ? `<div class="sec-t" style="margin-top:12px">Future career path</div><p class="sm">${p.growthPlan ? esc(p.growthPlan) : `<span class="late">None on record yet</span>`}</p>
        <div class="sec-t" style="margin-top:10px">Leadership readiness and succession</div>${succ.length ? `<div class="rows">${succ.map(s => `<div><span><a class="plink" ${on(() => profile(P_(s.name)))}>${esc(s.name)}</a> <span class="xs faint">${P_(s.name).level} · ${esc(boxOf(s.box).n)}</span></span>${chip(READY[s.ready], s.ready === "now" ? "g" : s.ready === "1y" ? "b" : "a")}</div>`).join("")}</div>` : `<p class="sm">${chip(READY[p.succ] || "Not assessed", p.succ === "now" ? "g" : p.succ === "1y" ? "b" : "a")} ${p.succNotes ? esc(p.succNotes) : `<span class="faint">No successor named</span>`}</p>`}` : ""}
        ${p.mgr && CXOS.some(c => c.n === p.mgr) ? `<label class="fl" style="margin-top:12px"><span class="sec-t">Recognition category (reports to a CXO)</span>${sel(S.recCat[p.id] || p.recCat || "Steady", ["Champion", "Builder", "Steady", "Needs support"], v => { S.recCat[p.id] = v; persist(); audit(`${p.name} recognition → ${v}`); }, "Recognition category")}</label>` : ""}`)}</div>`
    + `<div class="grid g3c">${card("Box · current and last", "From the employee record", `<div class="bxc"><div class="on"><b>${esc(cb.n)}</b> ${ragChip(boxRag(cb))}<span class="xs faint">Owner ${esc(cb.owner)}${known(cb.margin) ? ` · margin ${cb.margin}%` : ""}</span></div>${pb ? `<div><b>${esc(pb.n)}</b> ${ragChip(boxRag(pb))}<span class="xs faint">Until ${fmtM(p.boxFrom)} · owner ${esc(pb.owner)}</span></div>` : `<div><span class="xs faint">Earlier boxes are not recorded</span></div>`}</div>`)}
      ${card("Rating progress", "H2 and annual rating · hover a point for level and designation", ratingChart(p))}
      ${p.roadmap ? card("Career roadmap", "From the career path and recommended actions on record", `<div class="road"><div class="rd-now"><span class="xs faint">Now</span><b class="sm">${p.level} · ${esc(p.title)}</b></div><div class="rd-arrow">→</div><div class="rd-next"><span class="xs faint">Next</span><b class="sm">${esc(p.roadmap.next)}</b><span class="xs">${esc(p.roadmap.when)}</span></div></div>${p.roadmap.focus.length ? `<div class="sec-t" style="margin-top:8px">Focus areas</div><p class="sm">${p.roadmap.focus.map(esc).join(" · ")}</p>` : ""}`) : ""}</div>`
    + (mine.length ? card(`${first(p.name)}'s reportees · ${mine.length}`, "Click a row for their page", peopleTable(mine, { key: "rep:" + p.id })) : "")
    + card("Comments", "Visible to HR and the manager line", `${p.note && d0.canEdit ? `<div class="cmt"><b class="xs">HRBP insight on record</b><p class="sm" style="white-space:pre-line">${esc(p.note)}</p></div>` : ""}${cm.map(c => `<div class="cmt"><b class="xs">${esc(c.who)} · ${esc(c.t)}</b><p class="sm">${esc(c.m)}</p></div>`).join("")}${d0.canEdit ? `<textarea id="cmt" class="ta" placeholder="Add a comment"></textarea><div style="margin-top:8px"><button class="btn sm" ${on(() => { const v = document.getElementById("cmt").value.trim(); if (!v) return; const c = { who: ME.name, t: fmtD(TODAY), m: v }; HOOK.addComment(p.id, v).then(() => { (S.comments[p.id] = S.comments[p.id] || []).push(c); audit("Comment on " + p.name); render(); toast("Comment saved"); }).catch(e => toast("Not saved: " + e.message)); })}>Save comment</button></div>` : cm.length ? "" : `<p class="empty">No comments yet.</p>`}`);
}

/* ---------- HRBP Tracker additions ---------- */
function pageTracker() {
  const base = pageTrackerV8(), h = S.role === "hrbp" ? ROLE().who : S.trkH, show = id => visible("tracker", id);
  const plan = (h ? [h] : HRBPS).flatMap(planFor), e2 = E2P_HIST, done = e2.filter(e => e.out !== "In progress"), abs = done.filter(e => e.out.startsWith("Absorbed"));
  const extra = (show("esc") ? card(`Escalations · ${S.esc.filter(e => e.st !== "Resolved").length} open`, "Raised by HRBPs from their Compass · saved in this browser", escList(h)) : "")
    + (show("plan") ? foldCard("plan", `Collated HRBP action plan · ${plan.length}`, `${["Intervention", "Action", "Initiative"].map(t => `${plan.filter(r => r.type === t).length} ${t.toLowerCase()}s`).join(" · ")} · ${plan.filter(r => S.planSt[r.id] === "Blocked").length} blocked · every HRBP in one place`, () => planTable(plan, "tplan", true)) : "")
    + (show("e2p") ? card("E2P conversion", "Employees successfully absorbed back after the E2P process", `<div class="grid g3">${kpi("Absorbed back", pctT(pct(abs.length, done.length)), `${abs.length} of ${done.length} completed`, "g", () => { })}${kpi("Exited", done.length - abs.length, "after E2P", "a", () => { })}${kpi("In progress", e2.length - done.length, "open now", "b", () => { })}</div>`) : "");
  return base + extra;
}
function pageTDetail() {
  const v = S.view, st = STAGES.find(s => s[0] === v.stage), L = LOGS.filter(l => l.hrbp === v.hrbp && TP.find(t => t.id === l.tp).st === v.stage);
  return hdr(`<a class="lk" ${on(() => go("tracker"))}>HRBP Tracker</a> › Stage heat map`, `${esc(v.hrbp)} · ${st[2]} ${st[1]}`, `${L.filter(l => ["overdue", "open"].includes(tstat(l))).length} pending · ${L.filter(l => ["ontime", "late"].includes(tstat(l))).length} closed`, backBtn())
    + card("Pending", "Nudge the HRBP to close each one", logTable(L.filter(l => ["overdue", "open"].includes(tstat(l))), "td:p" + v.hrbp + v.stage, { nudgeHrbp: true }))
    + card("Closed", "", logTable(L.filter(l => ["ontime", "late"].includes(tstat(l))), "td:c" + v.hrbp + v.stage))
    + card("Escalations from this HRBP", "", escList(v.hrbp));
}

/* ---------- Admin additions: 9-box criteria, auto-nudges, access ---------- */
ASEC.splice(2, 0, ["nine", "9-box criteria"], ["crit", "Criticality criteria"], ["nudges", "Auto-nudges"], ["access", "Role-based access"]);
function pageAdmin() {
  const a = S.adm; if (!["nine", "crit", "nudges", "access"].includes(a)) return pageAdminV8();
  const n = S.cfg.nine, num_ = (k, step = .1, min = 1, max = 5) => `<input class="inp" type="number" step="${step}" min="${min}" max="${max}" value="${n[k]}" ${(() => { const i = H.length; H.push(e => { n[k] = +e.target.value; if (!/^nova/.test(k)) n.custom = true; persist(); audit(`9-box ${k} → ${e.target.value}`); render(); }); return `data-chg="${i}"`; })()}>`;
  let b = "";
  if (a === "nine") { const cnt = k => PEOPLE.filter(p => !isTop(p) && segKey(p) === k).length;
    b = card("How people are placed in the 9-box", "Edit the criteria; every Compass re-places employees straight away", `<div class="grid g2"><div><div class="sec-t">Performance axis</div><div class="form2"><label><span class="xs">Based on</span>${sel(n.perfBasis, [["latest", CY.now + " rating"], ["h2", CY.prev + " rating"], ["weighted", `Weighted ${CY.prev} and ${CY.now}`], ["avg2", `Average of ${CY.prev} and ${CY.now}`]], v => { n.perfBasis = v; n.custom = true; persist(); }, "Basis")}</label>${n.perfBasis === "weighted" ? `<label><span class="xs">${CY.prev} weight %</span>${num_("wH1", 1, 0, 100)}</label><label><span class="xs">${CY.now} weight %</span>${num_("wH2", 1, 0, 100)}</label>` : ""}<label><span class="xs">Supernova: performance from</span>${num_("nova")}</label><label><span class="xs">High performance from</span>${num_("perfHi")}</label><label><span class="xs">Medium performance from</span>${num_("perfMid")}</label></div><p class="xs faint">Below the medium threshold = low performance.</p></div>
      <div><div class="sec-t">Potential axis</div><div class="form2"><label><span class="xs">Based on</span>${sel(n.potBasis, [["keka", "Potential rating on record"]], v => { n.potBasis = v; persist(); }, "Potential basis")}</label><span></span><label><span class="xs">High potential from (score 1–5)</span>${num_("potHi")}</label><label><span class="xs">Medium potential from</span>${num_("potMid")}</label><label><span class="xs">Supernova: potential${n.novaPot >= 5 ? "" : " from"}</span>${num_("novaPot")}</label>
        ${n.potBasis === "composite" ? `<label><span class="xs">Weight · Keka potential %</span>${num_("wKeka", 1, 0, 100)}</label><label><span class="xs">Weight · learning applied %</span>${num_("wLearn", 1, 0, 100)}</label><label><span class="xs">Weight · initiatives taken up %</span>${num_("wInit", 1, 0, 100)}</label>` : ""}</div><p class="xs faint">${n.custom ? "Using your edited criteria, in this browser only. People placed by hand stay where they were put. Reset to go back to the saved positions." : "Showing the 9-box positions saved in the database, including manual moves. Editing a threshold previews a different placement in this browser; people placed by hand stay where they were put."}</p></div></div>`)
      + card("Boxes, names and current placement", "Rename a box if your organisation uses different labels", `<div class="nine adm"><span></span>${["L", "M", "H"].map(c => `<span class="hh">${{ L: "Low perf.", M: "Solid", H: "High perf." }[c]}</span>`).join("")}${["H", "M", "L"].map(pt => `<span class="rl">${{ H: "High potential", M: "Medium", L: "Low" }[pt]}</span>${["L", "M", "H"].map(pf => { const kk = pf + pt; return `<div class="cell c-mid"><input class="inp" value="${esc(segName(kk))}" ${(() => { const i = H.length; H.push(e => { n.labels = { ...(n.labels || {}), [kk]: e.target.value }; persist(); render(); }); return `data-blur="${i}"`; })()}><b>${cnt(kk)}</b><span class="xs faint">${segRule(kk) ? esc(segRule(kk)) : `${{ H: "Perf ≥ " + n.perfHi, M: "Perf ≥ " + n.perfMid, L: "Perf < " + n.perfMid }[pf]} · ${{ H: "Pot ≥ " + n.potHi, M: "Pot ≥ " + n.potMid, L: "Pot < " + n.potMid }[pt]}`}</span></div>`; }).join("")}`).join("")}</div><div style="margin-top:10px"><button class="btn ghost sm" ${on(() => { S.cfg.nine = { ...NINE0, labels: {} }; persist(); render(); toast("Criteria reset"); })}>Reset to default</button> <span class="xs faint">${cnt("NA")} not placed: no performance or potential rating yet</span></div>`); }
  if (a === "crit") { const c = S.cfg.crit, all = PEOPLE.filter(p => !isTop(p)), by = all.filter(critByRule), sug = all.filter(critSuggest), mk = all.filter(p => p.crit), noS = all.filter(p => !known(p.succ)).length;
    const nIn = (k, lo, hi, step, lab) => `<input class="inp" style="width:80px" type="number" step="${step}" min="${lo}" max="${hi}" aria-label="${lab}" value="${c[k]}" data-chg="${hid(e => { const v = +e.target.value; if (!(v >= lo && v <= hi)) { toast(`Enter a number from ${lo} to ${hi}`); render(); return; } c[k] = v; persist(); audit(`Criticality ${lab.toLowerCase()} → ${v}`); render(); })}">`;
    const row = (k, note) => { const nc = CRITC[k][3] && !CRITC[k][3](); return `<div><span class="sm"><b class="sm">${k === "perf" ? `Their performance is ${rt(c.perfMin)} or above` : CRITC[k][0]}</b><span class="xs muted" style="display:block">${note}</span></span><span class="acts" style="flex-wrap:nowrap">${k === "perf" ? nIn("perfMin", 1, 5, .1, "Performance from") : ""}${nc ? chip("Not connected yet", "") : chip(`${all.filter(CRITC[k][1]).length} people`, "b")}${swt(c[k], v => { c[k] = v; audit(`Criticality: ${CRITC[k][0]} → ${v ? "on" : "off"}`); }, "")}</span></div>`; };
    b = card("What makes a person critical", "Edit the criteria; the suggestions update straight away. A mark already on the employee record always wins.", `<div class="rows"><div><span class="sm"><b class="sm">A person is critical when at least this many are true</b></span>${nIn("min", 1, 4, 1, "Conditions needed")}</div>
      ${row("runs", "Owns a box, or has at least one direct report.")}${row("succ", CRITC.succ[3]() ? `Read from the leadership-readiness field: nobody ready now or within a year.${noS ? ` ${noS} ${noS === 1 ? "person has" : "people have"} no entry; that is unknown, so it is not counted.` : ""}` : "No leadership-readiness entry is on record for anyone, so this is not counted.")}${row("hard", "This needs a person's decision and there is no field for it yet, so it is not counted.")}${row("perf", "Uses the current performance rating, exactly as recorded.")}</div>`)
      + card("Who the rule marks today", "Suggestions never change the employee record", `<div class="rows"><div><span class="sm">The rule marks as critical</span><button class="btn ghost sm" ${on(() => drill("Critical by the criteria", "Criticality criteria", by))}><b>${by.length}</b> ${by.length === 1 ? "person" : "people"}</button></div><div><span class="sm">Of these, suggested by criteria (not marked on the record)</span><button class="btn ghost sm" ${on(() => drill("Suggested by criteria", "Criticality criteria", sug))}><b>${sug.length}</b> ${sug.length === 1 ? "person" : "people"}</button></div><div><span class="sm">Already marked critical on the record (kept as they are)</span><button class="btn ghost sm" ${on(() => drill("Marked critical", "Criticality criteria", mk))}><b>${mk.length}</b> ${mk.length === 1 ? "person" : "people"}</button></div></div><div style="margin-top:10px"><button class="btn ghost sm" ${on(() => { S.cfg.crit = { ...CRIT0 }; persist(); render(); toast("Criteria reset"); })}>Reset to default</button></div>`); }
  if (a === "nudges") { const R_ = S.cfg.nudges || (S.cfg.nudges = NUDGE_RULES0.map(r => ({ ...r })));
    b = card("Standard auto-nudges", "Clear criteria · who gets it · how often · switch off or edit", `<div class="tblwrap"><table class="tbl"><thead><tr><th>Indicator</th><th>Criteria</th><th>Sent to</th><th>Frequency</th><th>On</th></tr></thead><tbody>${R_.map(r => `<tr><td><b class="sm">${esc(r.n)}</b></td><td><input class="inp wide" value="${esc(r.c)}" ${(() => { const i = H.length; H.push(e => { r.c = e.target.value; persist(); }); return `data-blur="${i}"`; })()}></td><td><input class="inp wide" value="${esc(r.to)}" ${(() => { const i = H.length; H.push(e => { r.to = e.target.value; persist(); }); return `data-blur="${i}"`; })()}></td><td><input class="inp wide" value="${esc(r.f)}" ${(() => { const i = H.length; H.push(e => { r.f = e.target.value; persist(); }); return `data-blur="${i}"`; })()}></td><td>${swt(r.on, v => { r.on = v; persist(); })}</td></tr>`).join("")}</tbody></table></div>`); }
  if (a === "access") { const uniq = [...new Set(BOXES.map(b => b.owner))]; const U = [...CXOS.map(c => ({ n: c.n, r: "CXO", d: "All boxes under them", sc: BOXES.filter(b => b.cxo === c.n).map(b => b.n) })), ...uniq.map(o => ({ n: o, r: "Manager / box owner", d: "Own team plus managers and teams reporting into them", sc: [`${treeOf(o).length} people`] })), ...HRBPS.map(h => ({ n: h, r: "HRBP", d: "Their assigned boxes", sc: boxesOfHrbp(h).map(b => b.n) }))];
    b = card("Role-based access", "Limited by role · everyone sees only their own scope · Admin (CHRO) sees everything", `<div class="keyrow"><span><b>Manager / box owner</b> own team, including managers and teams reporting into them</span><span><b>CXO</b> all boxes under them</span><span><b>HRBP</b> their assigned boxes only; confidential signals stay with the HRBP</span></div>` + stable("access", U, [{ k: "n", h: "User", v: u => `<b class="sm">${esc(u.n)}</b>`, s: u => u.n }, { k: "r", h: "Role", v: u => chip(u.r, u.r === "CXO" ? "v" : u.r === "HRBP" ? "b" : ""), f: u => u.r }, { k: "d", h: "Access rule", v: u => `<span class="sm">${esc(u.d)}</span>` }, { k: "sc", h: "Currently sees", v: u => `<span class="xs">${esc(u.sc.join(", "))}</span>` }, { k: "o", h: "Override", v: () => `<span class="xs faint">Enforced by the database at sign-in</span>` }], { text: u => u.n + u.r })); }
  return hdr("Admin", "Settings", "Structure each page, the 9-box and criticality criteria, auto-nudges and access. Layout choices apply to this browser.", "") + `<div class="adm"><nav class="anav">${ASEC.map(([k, l]) => `<button class="${S.adm === k ? "on" : ""}" ${on(() => { S.adm = k; render(); })}>${l}</button>`).join("")}</nav><div>${b}</div></div>`;
}

/* ---------- modals ---------- */
const mwrap = (title, body) => `<div class="scrim z2" ${on(() => { S.modal = null; render(); })}></div><div class="modal wide" role="dialog" aria-modal="true"><div class="mh"><h3>${title}</h3><button class="x" aria-label="Close" ${on(() => { S.modal = null; render(); })}>${ic("x", 14)}</button></div><div class="mb">${body}</div></div>`;
const val = id => (document.getElementById(id) || {}).value || "";
function addAction(m, picked) {
  const a = { kind: m.kind, target: m.target, owner: m.to, due: fmtD(addD(+m.due)), st: "Open" }; S.actions.unshift(a);
  HOOK.addAction({ title: `${m.kind}: ${m.target}`, category: m.kind, owner_email: emailOf(m.to), emp_id: picked.length === 1 ? picked[0].id : null, emp_name: picked.map(p => p.name).join(", ").slice(0, 400) || null, context: `Owner ${m.to} · due ${a.due}` }).then(id => { a.id = id; }).catch(e => { S.actions = S.actions.filter(x => x !== a); render(); toast("Action not saved: " + e.message); });
}
const MODAL9 = {
  esc(m) { return mwrap("Escalate now", `<label class="fl"><span class="sec-t">What is blocked</span>${sel(m.what || "Manager not responding", ["Manager not responding", "Touchpoint blocked", "Policy exception needed", "Employee issue needs senior support", "Other"], v => { m.what = v; }, "Issue")}</label><label class="fl"><span class="sec-t">About</span><input id="eabout" class="inp wide" value="${esc(m.about)}"></label><label class="fl"><span class="sec-t">Escalate to</span>${sel(m.to || "HRBP Lead", ["HRBP Lead", "CHRO", "CXO of the box", "Box owner"], v => { m.to = v; }, "To")}</label><label class="fl"><span class="sec-t">Note</span><textarea id="enote" class="ta"></textarea></label><div class="mf"><button class="btn sm" ${on(() => { S.esc.unshift({ id: "E" + Date.now(), by: hrbpName(), to: m.to || "HRBP Lead", what: m.what || "Manager not responding", about: val("eabout") + (val("enote") ? " · " + val("enote") : ""), at: fmtD(TODAY), st: "Open" }); persist(); audit("Escalation raised"); S.modal = null; toast("Escalation logged in this browser"); render(); })}>Escalate</button></div>`); },
  mom(m) { const mg = [...STUBS, ...PEOPLE].filter(p => (p.stub || lvlN(p.level) >= 5) && !isTop(p) && reportsOf(p.name).some(r => boxesOfHrbp(m.h).some(b => b.id === r.box)));
    return mwrap("Minutes of a connect (L5+)", `<label class="fl"><span class="sec-t">Connect with</span>${sel(m.with || (mg[0] || {}).name, mg.map(p => [p.name, `${p.name} · ${boxOf(p.box).n}`]), v => { m.with = v; }, "With")}</label><label class="fl"><span class="sec-t">Minutes</span><textarea id="mnotes" class="ta tall" placeholder="What was discussed"></textarea></label><label class="fl"><span class="sec-t">Actions (one per line: action — owner)</span><textarea id="macts" class="ta" placeholder="Stay conversation with a team member — manager name"></textarea></label><div class="mf"><button class="btn sm" ${on(() => { const w_ = m.with || (mg[0] || {}).name, p = P_(w_), id = "N" + Date.now(), acts = val("macts").split("\n").filter(Boolean).map(l => { const [t, o] = l.split("—"); return { t: (t || "").trim(), owner: (o || m.h).trim(), due: addD(7) }; }); const c = { id, hrbp: m.h, with: w_, box: p.box, date: TODAY, notes: val("mnotes") || "—", acts, st: "Draft" }; S.mom.push(c); S.outbox.unshift({ id: "MOM" + id, mom: id, to: w_, subj: `Minutes: HRBP connect on ${fmtD(TODAY)}`, body: `Hi ${first(w_)},\n\nThanks for the time today. Notes:\n${c.notes}\n\nActions:\n${acts.map(a => `• ${a.t} — ${a.owner}, by ${fmtD(a.due)}`).join("\n")}`, by: m.h, at: fmtD(TODAY), st: "Awaiting approval" }); persist(); S.modal = null; toast("Minutes saved · email draft waiting for your approval"); render(); })}>Save minutes and draft email</button></div>`); },
  tcon(m) { const { ppl } = scopeFor("hrbp"), ks = ppl.filter(p => p.crit || isHipo(p));
    return mwrap("HiPo / critical talent connect", `<label class="fl"><span class="sec-t">Employee</span>${sel(m.emp || (ks[0] || {}).name, ks.map(p => p.name), v => { m.emp = v; }, "Employee")}</label><label class="fl"><span class="sec-t">Inputs from the conversation</span><textarea id="tin" class="ta"></textarea></label><label class="fl"><span class="sec-t">Actionables</span><input id="tact" class="inp wide"></label><label class="pk"><input type="checkbox" id="tconf"> Mark confidential (stays with the HRBP; not used in Manager or CXO signals)</label><div class="mf"><button class="btn sm" ${on(() => { S.tcon.push({ id: "TC" + Date.now(), hrbp: hrbpName(), emp: m.emp || (ks[0] || {}).name, date: TODAY, inputs: val("tin") || "—", acts: val("tact") || "—", conf: document.getElementById("tconf").checked }); persist(); S.modal = null; toast("Connect saved"); render(); })}>Save</button></div>`); },
};

/* ================= Drawers, modals, shell ================= */
function plist(list) { return list.length ? `<div class="rows">${list.map(p => `<div ${clk(() => profile(p))} style="cursor:pointer">${pname(p)}<span>${ragChip(ragOf(p))} ${chip(flight(p), toneOfFlight(flight(p)))}</span></div>`).join("")}</div>` : `<p class="empty">No one here.</p>`; }
function blist(list) { return list.length ? `<div class="rows">${list.map(b => { const s = boxStats(b); return `<div ${clk(() => openBox(b))} style="cursor:pointer"><span><b class="sm">${esc(b.n)}</b><div class="xs faint">${esc(b.owner)} · ${s.hc} people </div></span>${ragChip(s.rag)}</div>`; }).join("")}</div>` : `<p class="empty">No boxes.</p>`; }
function elist(list) { return list.length ? `<div class="rows">${list.map(e => `<div><span><b class="sm">${esc(e.name)}</b><div class="xs faint">${esc(boxOf(e.box).n)} · left ${fmtD(e.when)} ${known(e.tenM) ? ` · after ${e.tenM} months` : ""} · ${esc(e.theme)}</div></span><span>${e.crit ? chip("Critical", "r") : ""} ${e.hipo ? chip("HiPo", "v") : ""}</span></div>`).join("")}</div>` : `<p class="empty">None.</p>`; }

function drawer() {
  const d = S.drawer; if (!d) return ""; let h = "", b = "";
  if (d.type === "list") { h = `<h2>${esc(d.title)}</h2><p>${d.people.length} people · ${esc(d.sub || "")}</p>`; b = plist(d.people); }
  if (d.type === "exits") { h = `<h2>${esc(d.title)}</h2><p>${d.exits.length} exits</p>`; b = elist(d.exits); }
  if (d.type === "ask") { h = `<h2>Ask FieldSense</h2><p>Role-aware answers from your data. Unanswerable questions are logged.</p>`; b = askDrawerBody(); }
  if (d.type === "tps") { h = `<h2>Touchpoint standards</h2><p>${TP.length} touchpoints · SLA, what good looks like, evidence and escalation</p>`; b = STAGES.map(([sid, sn]) => `<div><div class="sec-t">${sn}</div><div class="rows">${TP.filter(t => t.st === sid).map(t => `<div style="flex-direction:column;align-items:flex-start;gap:2px"><b class="sm">${t.n} ${chip(CRIT[t.c], t.c === "C" ? "r" : t.c === "H" ? "a" : "")}</b><span class="xs muted">${t.slaTxt} · ${esc(t.std)} · evidence: ${esc(t.ev)} · escalate: ${esc(t.esc)}</span></div>`).join("")}</div></div>`).join(""); }
  if (d.type === "actions") { h = `<h2>My actions · ${myActs().length}</h2><p>Saved to the shared action tracker</p>`; b = msgPanel() + (myActs().length ? `<div class="rows">${myActs().map((a, i) => `<div><span><b class="sm">${esc(a.kind)} · ${esc(a.target)}</b><div class="xs faint">Owner ${esc(a.owner)} · due ${esc(a.due || "–")}${a.note ? " · " + esc(a.note) : ""}</div></span>${a.st === "Done" ? chip("Done", "g") : `<button class="btn ghost sm" ${on(() => { HOOK.doneAction(a.id).then(() => { a.st = "Done"; render(); }).catch(e => toast("Not saved: " + e.message)); })}>Done</button>`}</div>`).join("")}</div>` : `<p class="empty">No actions yet. Use “Action this” on any insight.</p>`); }
  return `<div class="scrim" ${on(() => { S.drawer = null; render(); })}></div><aside class="drawer" role="dialog" aria-modal="true"><div class="dh"><div>${h}</div><button class="x" aria-label="Close" ${on(() => { S.drawer = null; render(); })}>${ic("x", 14)}</button></div><div class="db" id="db">${b}</div></aside>`;
}

function modal() {
  const m = S.modal; if (!m) return ""; if (MODAL9[m.type]) return MODAL9[m.type](m); let h = "", b = "";
  const close = `<button class="x" aria-label="Close" ${on(() => { S.modal = null; render(); })}>${ic("x", 14)}</button>`;
  if (m.type === "reason") { h = "Why this change?"; b = `<p class="sm">${esc(m.what)}</p><textarea id="why" class="ta" placeholder="A reason is required. It is saved in the audit log."></textarea><div class="mf"><button class="btn ghost sm" ${on(() => { S.modal = null; render(); })}>Cancel</button><button class="btn sm" ${on(() => { const v = document.getElementById("why").value.trim(); if (!v) { toast("Please add a reason"); return; } m.apply(v); persist(); audit(`${m.what} · reason: ${v}`); S.modal = null; render(); toast("Saved · reason recorded"); })}>Save change</button></div>`; }
  if (m.type === "flight") { const p = PEOPLE.find(x => x.id === m.id); h = `Set flight risk · ${p.name}`; b = `<p class="sm">${!known(p.risk) || p.fr ? `From the employee sheet: <b>${flight(p)}</b>.` : `From the risk score: <b>${p.risk}/100 → ${p.risk >= S.cfg.th.high ? "High" : p.risk >= S.cfg.th.watch ? "Medium" : "Low"}</b>.`} A manual level overrides it in this browser until you clear it.</p><div class="seg" id="frseg">${["High", "Medium", "Low", "Clear"].map(v => `<button ${on(e => { m.v = v; document.querySelectorAll("#frseg button").forEach(x => x.classList.toggle("on", x.textContent === v)); })}>${v}</button>`).join("")}</div><textarea id="why" class="ta" placeholder="Reason (required), e.g. heard they are interviewing"></textarea><div class="mf"><button class="btn sm" ${on(() => { const v = document.getElementById("why").value.trim(); if (!m.v || !v) { toast("Choose a level and add a reason"); return; } const o = { ...(S.ov[p.id] || {}) }; if (m.v === "Clear") { delete o.fr; delete o.frWhy; } else { o.fr = m.v; o.frWhy = v; } S.ov[p.id] = o; persist(); audit(`${p.name} flight risk → ${m.v} · reason: ${v}`); S.modal = null; render(); toast("Flight risk updated"); })}>Save</button></div>`; }
  if (m.type === "gap") { h = "Log a gap"; b = `<p class="sm"><b>${esc(m.f.text)}</b></p><label class="fl"><span class="sec-t">Root cause</span><input class="inp wide" id="gr"></label><label class="fl"><span class="sec-t">Action</span><input class="inp wide" id="ga"></label><div class="mf"><button class="btn sm" ${on(() => { S.gaps.unshift({ gap: m.f.text, root: document.getElementById("gr").value || "—", act: document.getElementById("ga").value || "—", owner: m.f.hrbp, opened: fmtD(TODAY), recheck: fmtD(addD(30)), st: "Open" }); S.flagSt[m.f.id] = "Closed"; persist(); S.modal = null; render(); toast("Gap logged · re-check in 30 days"); })}>Log gap</button></div>`; }
  if (m.type === "box") { const bx = boxOf(m.id), s = boxStats(bx);
    h = `${bx.n}`; b = `<div class="bxpop"><div class="kv4"><div><span>Box rank</span><b>${known(bx.rank) ? "#" + bx.rank : "–"}</b></div><div><span>Status</span><b>${ragChip(s.rag)}</b></div><div><span>Box owner</span><b><a class="lk" ${on(() => { S.modal = null; profile(P_(bx.owner)); })}>${esc(bx.owner)}</a></b></div><div><span>People</span><b>${s.hc} ${known(bx.target) ? `<span class="xs faint">/ ${bx.target} target</span>` : ""}</b></div></div>
      ${m.level === 1 ? `<button class="btn sm" ${on(() => { m.level = 2; render(); })}>${ic("spark", 13)}Show insights</button>` : `<div class="sec-t" style="margin-top:6px">What stands out</div>${boxRead(bx).slice(0, 2).map(q => `<p class="sm spec"><b>Insight</b> ${esc(q[1])}</p>${q[2] ? `<p class="sm spec"><b>Analysis</b> ${esc(q[2])}</p>` : ""}`).join("")}<div class="sec-t" style="margin-top:6px">Insights</div><div class="kv4">
        <div title="How motivated the people in this box are, 0 to 100"><span>Energy (motivation, 0–100)</span><b>${known(bx.energy) ? bx.energy : "–"}</b><i class="mbar"><i style="width:${bx.energy || 0}%" class="${bx.energy >= 65 ? "g" : bx.energy >= 50 ? "a" : "r"}"></i></i></div>
        <div><span>Average performance</span><b>${rt(s.perf)} / 5</b><i class="mbar"><i style="width:${s.perf / 5 * 100}%" class="${s.perf >= 3.4 ? "g" : "a"}"></i></i></div>
        <div ${clk(() => { S.modal = null; drill(bx.n + " · HiPos", "Box insights", s.hipo); })}><span>HiPos</span><b>${s.hipo.length}</b></div>
        <div ${clk(() => { S.modal = null; drill(bx.n + " · flight risk", "Box insights", [...s.high, ...s.watch]); })}><span>Flight risk</span><b>${s.high.length} high · ${s.watch.length} medium</b></div>
        <div ${clk(() => { S.modal = null; drill(bx.n + " · low performers", "Box insights", s.lopo); })}><span>Low performers</span><b>${s.lopo.length}</b></div>
        <div><span>Margin · revenue per head</span><b>${known(bx.margin) ? `${bx.margin}% · ₹${bx.rev} L` : "–"}</b></div>
        <div><span>Pay vs. band</span><b>${band(bx.compa)}</b></div><div><span>Exits in 12 months</span><b>${s.exits.length}${s.early.length ? ` (${s.early.length} early)` : ""}</b></div></div>`}
      <div class="mf"><button class="btn ghost sm" ${on(() => { S.modal = null; if (S.route !== "box") pushHist(); S.boxSel = bx.id; S.x = {}; S.view = null; S.drawer = null; S.boxView = "overview"; S.route = "box"; render(); window.scrollTo(0, 0); })}>Open in Box Structure</button><button class="btn sm" ${on(() => { S.modal = null; actionThis(bx.n); })}>Action this</button></div></div>`; }
  return `<div class="scrim z2" ${on(() => { S.modal = null; render(); })}></div><div class="modal" role="dialog" aria-modal="true"><div class="mh"><h3>${h}</h3>${close}</div><div class="mb">${b}</div></div>`;
}

/* ---------- shell ---------- */
const visTabs = () => S.cfg.tabs.filter(t => t.on && t.roles.includes(S.role));
const PAGEFN = { tdetail: pageTDetail, tab: pageTab, insight: pageInsight, list: pageList, person: pagePerson, cxo: pageCXO, mgr: pageMgr, hrbp: pageHRBP, stage: pageStage, box: pageBox, tracker: pageTracker, settings: pageSettings, admin: pageAdmin };
function go(r) { if (["cxo", "mgr", "hrbp", "box", "tracker"].includes(r)) { S.dash = r; S.hist = []; } if (r === "cxo") S.who = "mgr"; S.route = r; S.drawer = null; S.view = null; S.x = {}; if (r !== "stage") S.scope = ""; render(); window.scrollTo(0, 0); }
function canSee(r) { if (["settings", "tab", "insight", "list", "person", "tdetail"].includes(r)) return r === "settings" || (r === "insight" ? !!S.ins : r === "person" ? S.pid != null : !!S.view); if (r === "admin") return S.role === "admin"; if (r === "stage") return canSee("hrbp"); return visTabs().some(t => t.id === r); }
/* last line of defence: a missing number reads as a dash, never as NaN */
const tidy = h => h.replace(/>([^<]*)</g, (m, t) => /NaN|undefined/.test(t) ? ">" + t.replace(/(₹)?(NaN|undefined)( ?%| L\b)?/g, "–") + "<" : m);
function render() {
  if (dead) return;
  H = []; T = [];
  if (!S.route || !canSee(S.route)) S.route = (visTabs()[0] || { id: "settings" }).id;
  const key = S.route + "|" + S.orgView + "|" + S.scope + "|" + S.role + "|" + S.boxSel + "|" + S.pid + "|" + S.hist.length; S._anim = key !== S.animKey;
  document.documentElement.dataset.theme = S.prefs.theme;
  document.body.classList.toggle("motion-off", !S.prefs.motion);
  /* compact Compass pages; an overlay that is already open must not play its entrance again */
  document.body.classList.toggle("comp", ["cxo", "mgr", "hrbp"].includes(S.route)); document.body.classList.toggle("ovd", !!S._d && !!S.drawer); document.body.classList.toggle("ovm", !!S._m && !!S.modal); S._d = !!S.drawer; S._m = !!S.modal;
  const r = ROLE();
  const nav = visTabs().map(t => `<button class="${S.route === t.id || (t.id === "hrbp" && S.route === "stage") || (["tab", "insight", "list", "person", "tdetail"].includes(S.route) && S.dash === t.id) ? "on" : ""}" ${on(() => go(t.id))}>${ic(t.ic)}${esc(t.n)}</button>`).join("");
  document.getElementById("app").innerHTML = tidy(`<div class="app ${S.route === "cxo" ? "noscroll" : ""}">
    <aside class="side"><div class="brand">${LOGO ? `<img src="${LOGO}" alt="FieldAssist">` : "<b style='color:#13203B'>FieldAssist</b>"}<small>FieldSense</small></div>
      <nav class="nav" aria-label="Main"><div class="grp">Compass &amp; tools</div>${nav}</nav>
      <div class="foot nav"><div class="me">${av(r.who)}<div><b>${esc(r.who)}</b><span>${esc(r.note)}</span></div></div>
      <button class="${S.route === "settings" ? "on" : ""}" ${on(() => go("settings"))}>${ic("set")}My settings</button>${S.role === "admin" ? `<button class="${S.route === "admin" ? "on" : ""}" ${on(() => go("admin"))}>${ic("adm")}Admin</button>` : ""}<button ${on(() => HOOK.signOut())}>${ic("exit")}Sign out</button></div></aside>
    <div class="main"><div class="top"><div class="ask" role="search">${ic("spark", 15)}<input id="askq" placeholder="Ask anything, e.g. “${dashRole() === "mgr" ? "What people goals should I set this quarter?" : dashRole() === "cxo" ? "What goal should I assign to " + esc(first(d0.defaults.mgr || "a manager")) + "?" : "Which interventions first this week?"}”" aria-label="Ask FieldSense"><button class="btn sm" type="button" id="askb">Ask</button></div><span class="sp"></span>
      <button class="btn ghost sm" ${on(() => { S.drawer = { type: "actions" }; render(); })}>${ic("bolt", 13)}Actions ${myActs().filter(a => a.st !== "Done").length + msgsTo().length ? `<span class="cnt">${myActs().filter(a => a.st !== "Done").length + msgsTo().length}</span>` : ""}</button>
      <label class="persona">Viewing as ${sel(S.role, ROLE_OPTS().map(x => [x.k, x.label]), v => { S.role = v; S.who = "mgr"; S.scope = ""; S.drawer = null; S.chat = []; const l = S.prefs.landing; S.route = l && canSee(l) ? l : (visTabs()[0] || {}).id; S.dash = S.route; S.hist = []; }, "Viewing as")}</label></div>
      <main class="content ${S._anim ? "enter" : ""} ${S.route === "cxo" ? "c-fit" : ""}" id="main">${PAGEFN[S.route]()}</main></div></div>${drawer()}${modal()}`);
  bind();
  if (S._anim) { S.animKey = key; countUp(); }
}
function countUp() {
  if (!S.prefs.countup || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("#main .num").forEach(el => { const txt = el.textContent, m = txt.match(/\d+(\.\d+)?/); if (!m) return; const tg = parseFloat(m[0]), dec = m[1] ? m[1].length - 1 : 0, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = txt.replace(m[0], (tg * e).toFixed(dec)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  document.querySelectorAll("#main .seesaw").forEach(el => { el.classList.remove("tilt"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("tilt"))); });
}
function bind() {
  document.querySelectorAll("[data-h]").forEach(el => {
    const f = H[+el.dataset.h]; if (el.tagName === "SELECT") return;
    if (el.tagName === "A") { el.addEventListener("click", e => { e.stopPropagation(); f(e); render(); }); return; }
    el.addEventListener("click", e => { e.stopPropagation(); f(e); });
    if (el.getAttribute("role") === "button") el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(e); } });
  });
  document.querySelectorAll("select[data-c]").forEach(el => el.addEventListener("change", e => { H[+el.dataset.c](e); persist(); }));
  document.querySelectorAll("[data-blur]").forEach(el => { const f = H[+el.dataset.blur]; el.addEventListener("change", e => { const t = { target: { value: e.target.value, checked: e.target.checked } }; setTimeout(() => f(t), 0); }); });
  document.querySelectorAll("[data-chg]").forEach(el => { const f = H[+el.dataset.chg]; el.addEventListener("change", e => { const t = { target: { value: e.target.value, checked: e.target.checked } }; setTimeout(() => f(t), 0); }); });
  const tipEl = document.getElementById("tip");
  document.querySelectorAll("[data-t]").forEach(el => {
    el.addEventListener("mouseenter", () => { const t = T[+el.dataset.t]; tipEl.innerHTML = `<div class="tt">${esc(t.t)}</div>${t.i ? `<div class="tr i"><span>Information</span><div>${esc(t.i)}</div></div>` : ""}${t.s ? `<div class="tr s"><span>Insight</span><div>${esc(t.s)}</div></div>` : ""}${t.a ? `<div class="tr m"><span>Analysis</span><div>${esc(t.a)}</div></div>` : ""}`; tipEl.hidden = false;
      const r = el.getBoundingClientRect(), q = tipEl.getBoundingClientRect(); let x = r.right + 12, y = r.top; if (x + q.width + 8 > innerWidth) x = r.left - q.width - 12; if (x < 8) { x = Math.min(innerWidth - q.width - 8, Math.max(8, r.left)); y = r.bottom + 8; if (y + q.height + 8 > innerHeight) y = r.top - q.height - 8; } if (y + q.height + 8 > innerHeight) y = innerHeight - q.height - 8; tipEl.style.left = x + "px"; tipEl.style.top = Math.max(8, y) + "px"; });
    el.addEventListener("mouseleave", () => tipEl.hidden = true);
  });
  tipEl.hidden = true;
  document.querySelectorAll("[data-in]").forEach(el => el.addEventListener("input", e => H[+el.dataset.in](e)));
  const goAsk = () => { const q = document.getElementById("askq").value.trim(); if (q) ask(q); else { S.drawer = { type: "ask" }; render(); } };
  document.getElementById("askb").addEventListener("click", goAsk); document.getElementById("askq").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); goAsk(); } });
  document.onkeydown = e => { if (e.key === "Escape" && (S.modal || S.drawer)) { if (S.modal) S.modal = null; else S.drawer = null; render(); } };
}
/* ================= v11 · signals in words, one message window, folds and box detail ================= */
const hid = fn => { H.push(fn); return H.length - 1; };
const isUnhappy = p => isHipo(p) && p.promoM >= 24 && p.compa < .9 && p.recog > 180;
const behind = p => p.ramp === "behind" || (p.joined > 60 && p.joined < 120 && p.connected === false);
/* who should act for a person or a box, when the name is on record */
const realName = n => n && n !== "–" && n !== "Unassigned" ? n : "";
const ownerN = b => realName(b.owner) || realName(b.hrbp) || "The HRBP";
const bossOf = p => realName(p.mgr) || ownerN(boxOf(p.box));
/* a sentence built from a number we do not have is dropped, never shown */
const okT = t => String(t || "").split(/(?<=[.!?])\s+/).filter(s => !/\b(undefined|NaN|null)\b/.test(s)).join(" ").trim();

/* ---------- people at risk by month: real snapshots only ---------- */
const RT = { all: ["All red", p => ragOf(p) === "r"], flight: ["Leaving", p => flight(p) === "High"], burn: ["Burnout", p => p.over >= 3 || p.leave > 180, "load"], grow: ["Growth & pay", p => isHipo(p) && (p.promoM >= 24 || p.compa < .9), "hipoPay"], perf: ["Performance", p => isLopo(p) || prev(p) - cur(p) >= 1] };
/* Manager Compass watch-outs: wide enough that every signal a manager may see belongs to a tab */
const WT = {
  all: [...RT.all, null, "flag", "Everyone whose employee status is Red"],
  wflight: ["Leaving", p => isAtRisk(p) || (p.mgrChg != null && p.mgrChg <= 90), null, "exit", "High or Medium flight risk, or a new manager in the last 90 days"],
  wburn: ["Burnout", p => p.over >= 3 || p.leave > 180 || workOf(p) === "On long leave", "load", "bolt", "After-hours work for 3+ weeks, no leave in 6 months, or on long leave"],
  wgrow: ["Growth & pay", p => RT.grow[1](p) || p.recog > 180 || (p.crit && (!p.growth || !covered(p))), null, "trend", "HiPos with no promotion in 24 months or paid under 90% of band, people not recognised in 6 months, critical people without a growth plan or successor"],
  wperf: ["Performance", p => isLopo(p) || prev(p) - cur(p) >= 1 || stuck3(p) || (p.mgrChg != null && p.mgrChg <= 180 && prev(p) - cur(p) >= 1), null, "clip", "Rated under 2.5, a rating drop of 1 or more, or rated 3 for three cycles"],
  wnew: ["New joiners", p => behind(p), "ramp", "users", "New joiners behind ramp or not connected by day 60"],
};
const WGRP = { leave: "wflight", burn: "wburn", grow: "wgrow", perf: "wperf", new: "wnew", team: "wflight" };
const RISKS = { ...RT, ...WT, all: RT.all };
const monKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const MONTHS = () => Array.from({ length: 12 }, (_, i) => new Date(TODAY.getFullYear(), TODAY.getMonth() - 11 + i, 1));
/* the database keeps no monthly history, so each visit records this month in this browser */
function snapRisk() { const keep = new Set(MONTHS().map(monKey)); Object.keys(S.trend).forEach(k => { if (!keep.has(k)) delete S.trend[k]; });
  S.trend[monKey(TODAY)] = Object.fromEntries(Object.entries(RISKS).filter(([, v]) => !v[2] || HAS[v[2]]).map(([k, v]) => [k, PEOPLE.filter(v[1]).map(p => p.id)])); persist(); }
/* the people on a risk in a month; null when that month was not recorded */
function riskIn(list, t, i) { if (i === 11) return list.filter(RISKS[t][1]); const k = monKey(MONTHS()[i]), s = (S.trend[k] || (d0.riskHistory || {})[k] || {})[t]; if (!s) return null; const ids = new Set(s); return list.filter(p => ids.has(p.id)); }
function trendChart(list, t) {
  const M = MONTHS(), G = M.map((_, m) => riskIn(list, t, m)), v = G.map(g => g && g.length), mx = Math.max(4, ...v.map(n => n || 0)), W = 680, Ht = 190, x = i => 24 + i * (W - 48) / 11, y = n => Ht - 32 - n / mx * (Ht - 86), name = d => d.toLocaleDateString("en-IN", { month: "short" });
  const pairs = v.map((n, i) => i).filter(i => i && v[i] != null && v[i - 1] != null), sp = [...pairs].sort((a, b) => (v[b] - v[b - 1]) - (v[a] - v[a - 1]))[0], rise = sp ? v[sp] - v[sp - 1] : 0;
  const tb = rise > 0 ? topBox(G[sp].filter(p => !G[sp - 1].includes(p))) : "", lx = sp ? Math.min(W - 118, Math.max(118, x(sp))) : 0;
  return `<svg class="trendsvg" viewBox="0 0 ${W} ${Ht}" role="group" aria-label="People at risk by month">${pairs.map(i => `<line x1="${x(i - 1)}" y1="${y(v[i - 1])}" x2="${x(i)}" y2="${y(v[i])}" stroke="${v[i] > v[i - 1] ? "#E8544E" : v[i] < v[i - 1] ? "#2EA36B" : "#9AA5BD"}" stroke-width="4" stroke-linecap="round"/>`).join("")}
    ${rise > 0 ? `<line x1="${x(sp)}" y1="26" x2="${x(sp)}" y2="${y(v[sp]) - 24}" stroke="#E8544E" stroke-dasharray="3 3"/><text x="${lx}" y="17" text-anchor="middle" font-size="13" font-weight="700" fill="var(--r)">Largest rise +${rise}${tb ? `: mostly ${esc(tb)}` : ""}</text>` : ""}
    ${v.map((n, i) => { const lab = `<text x="${x(i)}" y="${Ht - 8}" text-anchor="middle" font-size="12" fill="var(--muted)">${name(M[i])}</text>`; if (n == null) return `<g ${tip(fmtM(M[i]), "Not recorded", "", "")}><rect x="${x(i) - 24}" y="26" width="48" height="${Ht - 26}" fill="transparent"/><circle cx="${x(i)}" cy="${y(0)}" r="2.5" fill="var(--muted)" opacity=".45"/>${lab}</g>`;
      const up = i && v[i - 1] != null ? n - v[i - 1] : 0; return `<g ${clk(() => n && drill(`${RT[t][0]} · ${fmtM(M[i])}`, "Risk patterns", G[i]))} aria-label="${name(M[i])}: ${n} at risk" ${monthTip(list, t, i, G)}><rect x="${x(i) - 24}" y="26" width="48" height="${Ht - 26}" fill="transparent"/><circle cx="${x(i)}" cy="${y(n)}" r="${i === 11 ? 8 : 5.5}" fill="${up > 0 ? "#E8544E" : up < 0 ? "#2EA36B" : "#9AA5BD"}" stroke="#fff" stroke-width="2"/><text x="${x(i)}" y="${y(n) - 12}" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${n}</text>${lab}</g>`; }).join("")}</svg>`;
}
function riskTrend(ppl) { const t = RT[S.riskT] ? S.riskT : "all", src = RT[t][2], old = MONTHS().slice(0, 11).filter((_, i) => riskIn(ppl, t, i)).length;
  return `<div class="rk12"><div class="rt-h"><b class="rt-t">People at risk by month</b>${seg(Object.entries(RT).map(([k, v]) => [k, v[0]]), t, v => { S.riskT = v; })}</div>${src && !HAS[src] ? `<p class="empty">${esc(needs(src))}.</p>` : trendChart(ppl, t) + `<p class="xs faint">Click a month for the names. ${d0.riskHistory ? "Earlier months are invented for this preview." : old ? "Earlier months are what this browser recorded." : "Earlier months were not recorded; the line fills in from this month."}</p>`}</div>`; }
function monthTip(list, t, i, G) { const now = G[i], n = now.length, was = i ? G[i - 1] : null, m = fmtM(MONTHS()[i]); if (!n) return tip(`${m}: nobody`, "No one met this risk", "", "");
  const add = was ? now.filter(p => !was.includes(p)) : [], out = was ? was.filter(p => !now.includes(p)) : [], still = now.filter(RISKS[t][1]);
  return tip(`${m}: ${n} at risk`, `${RISKS[t][0]} · ${pct(n, list.length)}% of ${list.length} people`, was ? `${add.length ? `New: ${nlist(add, 2)}${topBox(add) && add.length > 1 ? `, mostly ${topBox(add)}` : ""}.` : "Nobody new."}${out.length ? ` Cleared: ${nlist(out, 2)}.` : ""}` : `Most are in ${topBox(now)}.`, i === 11 ? startWith(now) : still.length ? `${uc1(ofN(still.length, n))} ${be(still.length)} still on the list today: ${nlist(byRisk(still), 2)}.` : "None of them is on the list today."); }

/* the team's watch-outs: past months as a line, this month as the people themselves */
function teamWatch(ppl, bx) {
  const t = WT[S.watchT] ? S.watchT : "all", [name, , src, , means] = WT[t], off = k => WT[k][2] && !HAS[WT[k][2]], cnt = k => off(k) ? null : riskIn(ppl, k, 11).length;
  const tabs = `<div class="ptabs wtabs" role="group" aria-label="Watch-outs">${Object.entries(WT).map(([k, v]) => { const n = cnt(k); return `<button class="ptab ${k === t ? "on" : ""} ${n ? "" : "zero"}" aria-pressed="${k === t}" title="${esc(off(k) ? needs(v[2]) : v[4])}" ${on(() => { S.watchT = k; S.x.wP = null; render(); })}>${ic(v[3], 13)}<span>${v[0]}</span><b>${n == null ? "–" : n}</b></button>`; }).join("")}</div>`;
  if (off(t)) return tabs + `<p class="empty">${esc(needs(src))}.</p>`;
  const M = MONTHS(), G = M.map((_, i) => riskIn(ppl, t, i)), first_ = G.findIndex(Boolean), hist = first_ < 11, now = byRisk(G[11]), n = now.length, was = G[10], mon = d => d.toLocaleDateString("en-IN", { month: "short" });
  const nowL = [...now.filter(supernova), ...now.filter(p => !supernova(p))], cap = S.x.wAll ? 999 : 12, p = now.find(x => x.id === S.x.wP);
  const pick = q => { S.x.wP = S.x.wP === q.id ? null : q.id; render(); };
  const chart = () => { const v = G.map(g => g && g.length), mx = Math.max(3, ...v.map(x => x || 0)), W = 420, Ht = 118, c = 11 - first_, x = i => 16 + (i - first_) * (W - 22) / c, y = k => Ht - 26 - k / mx * (Ht - 50);
    return `<svg class="trendsvg" viewBox="0 0 ${W} ${Ht}" role="group" aria-label="${esc(name)} by month">${v.map((k, i) => i > first_ && k != null && v[i - 1] != null ? `<line x1="${x(i - 1)}" y1="${y(v[i - 1])}" x2="${x(i)}" y2="${y(k)}" stroke="${k > v[i - 1] ? "#E8544E" : k < v[i - 1] ? "#2EA36B" : "#9AA5BD"}" stroke-width="3" stroke-linecap="round"/>` : "").join("")}${v.map((k, i) => i < first_ || i === 11 ? "" : k == null ? `<g ${tip(fmtM(M[i]), "Not recorded", "", "")}><circle cx="${x(i)}" cy="${y(0)}" r="2.5" fill="var(--muted)" opacity=".45"/><text x="${x(i)}" y="${Ht - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">${mon(M[i])}</text></g>` : `<g ${clk(() => k && drill(`${name} · ${fmtM(M[i])}`, "Watch-outs", G[i]))} aria-label="${mon(M[i])}: ${k}" ${monthTip(ppl, t, i, G)}><rect x="${x(i) - 16}" y="0" width="32" height="${Ht}" fill="transparent"/><circle cx="${x(i)}" cy="${y(k)}" r="4.5" fill="${i > first_ && v[i - 1] != null && k > v[i - 1] ? "#E8544E" : i > first_ && v[i - 1] != null && k < v[i - 1] ? "#2EA36B" : "#9AA5BD"}" stroke="#fff" stroke-width="1.5"/><text x="${x(i)}" y="${y(k) - 9}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${k}</text><text x="${x(i)}" y="${Ht - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">${mon(M[i])}</text></g>`).join("")}</svg>`; };
  const ppl_ = `<div class="wnow"><div class="wnow-h"><b>${mon(M[11])}</b><span>${n ? `${n} ${n === 1 ? "person" : "people"} now` : "now"}</span></div>${n ? `<span class="cchips">${nowL.slice(0, cap).map((q, i) => pdot(q, i, pick, !!p && p.id === q.id)).join("")}${n > 12 ? `<button class="pdot more" ${on(() => { S.x.wAll = !S.x.wAll; render(); })}>${S.x.wAll ? "Less" : `+${n - 12}`}</button>` : ""}</span>` : `<div class="allclear">${ic("chk", 16)} All clear</div>`}</div>`;
  const top = now[0], d = was ? n - was.length : 0, start = top ? ` Start with <button class="lk" ${on(() => { S.x.wP = top.id; render(); })}>${esc(top.name)}</button>.` : "";
  const line = !n ? (was && was.length ? `${name} is down to nobody, from ${was.length} last month.` : `All clear: nobody on your team is on this list.`) : !was ? `${n} ${n === 1 ? "person needs" : "people need"} a look.${start}` : d ? `${name} is ${d > 0 ? "up" : "down"} by ${Math.abs(d)} since last month.${start}` : `${name} is the same as last month.${start}`;
  /* signals about a box or a leaver have no person to show, so they stay one click away */
  const rest = patternsFor("all", "mgr", ppl, bx).filter(q => (q.n && !q.people) || (q.kind === "group" && q.rows.some(z => z.n && !z.people))).flatMap(q => q.kind === "group" ? q.rows.filter(z => z.n && !z.people).map(z => ({ g: WGRP[q.gid], n: z.s.n, c: z.n, f: () => openSig(z) })) : [{ g: "wflight", n: q.name, c: q.n, f: () => q.boxes ? drillBoxes(q.name, "Watch-outs", q.boxes) : drillExits(q.name, "Watch-outs", q.exits) }]).filter(z => z.g === t);
  return tabs + `<div class="wgraph ${hist ? "" : "solo"}">${hist ? chart() : ""}${ppl_}</div><p class="wline sm">${line}</p>${hist ? (d0.riskHistory ? `<p class="xs faint">Earlier months are invented for this preview.</p>` : "") : `<p class="xs faint">History starts from this month.</p>`}${rest.length ? `<p class="xs muted wrest">Also: ${rest.map(z => `<button class="lk" ${on(z.f)}>${esc(z.n)} (${z.c})</button>`).join(" · ")}</p>` : ""}${p ? watchPanel(p) : ""}`;
}
function watchPanel(p) { const w = whyList(p); return `<div class="panel"><div class="ph"><h4><button class="lk" ${on(() => profile(p))}>${esc(p.name)}</button> ${tagChips(p)}</h4><button class="x" aria-label="Close details" ${on(() => { S.x.wP = null; render(); })}>${ic("x", 13)}</button></div><span class="why">${w.map(x => `<span>${esc(x)}</span>`).join("") || "<span>No active signal</span>"}</span><div class="do">Next: ${esc(doFor(p)[1])}</div>${rowActs(p)}</div>`; }

/* ---------- what a manager can do for a flagged person ---------- */
/* every reason a manager may see, in words */
function whyList(p) { return [...(isAtRisk(p) ? [`${flight(p)} flight risk`] : []), ...reasons(p), ...(p.crit && !p.growth ? ["Critical role, no growth plan"] : []), ...(p.crit && !covered(p) ? [known(p.succ) ? "Critical role, no ready successor" : "Critical role, no successor on record"] : []), ...(workOf(p) === "On long leave" ? ["On long leave"] : []), ...(ragOf(p) === "r" && !isAtRisk(p) && !reasons(p, true).length ? ["Employee status is Red on the record"] : [])]; }
const drv = (p, re) => isAtRisk(p) && p.drivers.some(d => re.test(d));
/* which actions fit the reasons on this person's row; confidential reasons never add one */
function actsFor(p) { const o = [], w = whyOf(p).out.length || whyList(p).some(x => x !== CONF);
  if (!w) return o;
  if (p.recog > 180 || drv(p, /recogni/i)) o.push("rec");
  if ((p.promoM >= 24 && (isHipo(p) || p.promoM >= 30)) || drv(p, /promotion/i)) o.push("promo");
  if (p.compa < .9 || drv(p, /\bpay\b|compensation|salary/i)) o.push("pay");
  if (!o.length || behind(p) || prev(p) - cur(p) >= 1 || (p.mgrChg != null && p.mgrChg <= 90) || p.leave > 180 || p.over >= 3 || flight(p) === "High") o.push("meet");
  return o; }
/* the reasons in a message: facts a manager may see, nothing confidential */
function safeWhy(p) { const l = [...(flight(p) === "High" ? ["high flight risk"] : []), ...reasons(p, true).map(lc1)]; return l.length ? `The reason${l.length === 1 ? "" : "s"}: ${l.join("; ")}.` : msgReason(p); }
const viewer = () => S.role === "admin" ? mgrName() : ROLE().who;
function hrbpMsg(p, k) { const h = realName(boxOf(p.box).hrbp), promo = k === "promo";
  return { key: (promo ? "RP" : "RC") + p.id, teams: 1, ch: "email", title: `${promo ? "Review for promotion" : "Review compensation"}: ${p.name}`, toOpts: [h || "HRBP Lead"], subj: `${promo ? "Review for promotion" : "Compensation review"}: ${p.name}`, ask: `Could you please review ${p.name} for ${promo ? "a promotion" : "a compensation correction"}?`,
    why: promo ? (known(p.promoM) && p.promoM >= 24 ? `The last promotion was ${p.promoM} months ago${known(p.now) ? `, and the current rating is ${rt(p.now)}` : ""}.` : `Time since the last promotion is recorded as a reason for flight risk${known(p.now) ? `, and the current rating is ${rt(p.now)}` : ""}.`) : p.compa < .9 ? `Current pay is ${Math.round(p.compa * 100)}% of the band${known(p.now) ? `, and the current rating is ${rt(p.now)}` : ""}.` : `Pay is recorded as a reason for flight risk${known(p.now) ? `, and the current rating is ${rt(p.now)}` : ""}.` }; }
function rowActs(p) { const a = actsFor(p); if (!a.length) return "";
  const btn = (i, l, t, f) => `<button class="actb" title="${esc(t)}" ${on(f)}>${ic(i, 12)}${l}</button>`, link = (i, l, t, href) => `<a class="actb" title="${esc(t)}" href="${href}" target="_blank" rel="noopener">${ic(i, 12)}${l}</a>`, n = first(p.name);
  if (p.mgr !== viewer()) { const m = realName(p.mgr); if (!m) return ""; const msg = ch => ({ key: "UP" + p.id, ch, title: `About ${p.name}`, toOpts: [m], subj: `Please follow up with ${p.name}`, ask: `Could you please act on this for ${p.name} this week?`, why: safeWhy(p) });
    return `<div class="racts">${btn("chat", "Email manager", `Email ${m}, ${n}'s direct manager. You press Send.`, () => compose(msg("email")))}${btn("bell", "Nudge manager", `Nudge ${m}, ${n}'s direct manager. You press Send.`, () => compose(msg("nudge")))}${msgChip("UP" + p.id)}</div>`; }
  const B = { rec: () => link("star", "Recognise", `Thank ${n} in Teams`, teamsLink(p.name, `Hi ${n}, thank you for `)), promo: () => btn("up", "Review for promotion", `Prepare a message to the HRBP about a promotion for ${n}`, () => compose(hrbpMsg(p, "promo"))), pay: () => btn("trend", "Review compensation", `Prepare a message to the HRBP about ${n}'s pay`, () => compose(hrbpMsg(p, "pay"))), meet: () => link("cal", "Book a meeting", `Open an Outlook invite with ${n}`, outlookLink(p.name)) };
  return `<div class="racts">${a.map(k => B[k]()).join("")}${msgChip("RP" + p.id)}${msgChip("RC" + p.id)}</div>`; }

const confSig = p => p.incDl || p.ijp || p.health;
const CONF = "Confidential: speak to your HRBP";
function reasons(p, safe) { const hr = !safe && prioKey() === "hrbp", o = [];
  if (p.over >= 3) o.push(`${p.over} weeks after-hours`);
  if (isHipo(p) || p.promoM >= 30) { if (p.promoM >= 24) o.push(`${p.promoM} months, no promotion`); }
  if (p.compa < .9) o.push(`Paid ${Math.round(p.compa * 100)}% of band`);
  if (prev(p) - cur(p) >= 1) o.push(`Rating ${rt(prev(p))} → ${rt(cur(p))}`); else if (isLopo(p)) o.push(`Rated ${rt(cur(p))}`);
  if (p.leave > 180) o.push(`No leave, ${Math.round(p.leave / 30)} months`);
  if (behind(p)) o.push(`Day ${p.joined}, off track`);
  if (p.mgrChg != null && p.mgrChg <= 90) o.push(`New manager, ${p.mgrChg} days`);
  if (p.recog > 180) o.push(`Not recognised, ${Math.round(p.recog / 30)} months`);
  if (stuck3(p)) o.push("Rated 3, three cycles");
  if (!safe) p.drivers.forEach(d => o.push(d));
  if (hr) { if (p.incDl) o.unshift("Increment letter download"); if (p.ijp) o.unshift("Internal application declined"); if (p.health) o.unshift("Wellbeing flag"); }
  else if (!safe && confSig(p)) o.push(CONF);
  return o; }
const whyHTML = (p, n = 3) => `<span class="why">${reasons(p).slice(0, n).map(x => `<span>${esc(x)}</span>`).join("") || "<span>No active signal</span>"}</span>`;
const riskScore = p => (isUnhappy(p) ? 60 : 0) + ({ High: 45, Medium: 22 }[flight(p)] || 0) + ({ r: 12, a: 5 }[ragOf(p)] || 0) + (p.risk || 0) / 10 + (p.crit ? 12 : 0) + (isHipo(p) ? 9 : 0) + (cur(p) || 0);
const byRisk = l => [...l].sort((a, b) => riskScore(b) - riskScore(a));
function doFor(p) { const hr = prioKey() === "hrbp"; if (isUnhappy(p)) return ["Stay conversation", "Hold a stay conversation, then prepare a growth or pay case"]; if (hr && p.health) return ["Wellbeing check-in", "Private check-in within 3 days"]; if (hr && p.incDl) return ["Stay conversation", "Stay conversation this week; never mention the download"];
  if (p.over >= 3) return ["Workload rebalance", "Move one deliverable and agree leave dates"]; if (isHipo(p) && (p.promoM >= 24 || p.compa < .9)) return ["Growth or pay case", "Prepare a growth or pay case"]; if (flight(p) === "High") return ["Stay conversation", "Hold a stay conversation this week"]; if (behind(p)) return ["Assign a buddy", "Assign a buddy and reset the 90-day plan"]; if (isLopo(p)) return ["E2P plan", "Agree a clear improvement plan"]; if (prev(p) - cur(p) >= 1) return ["Check-in on performance", "Ask what changed this cycle"]; if (p.leave > 180) return ["Plan leave", "Agree leave dates this week"]; if (p.recog > 180) return ["Recognise", "Recognise one specific piece of work"]; return ["Check in", "Keep the regular check-in"]; }
function msgReason(p) { const n = first(p.name); if (isUnhappy(p)) return `${n} is rated ${rt(cur(p))} and has gone ${p.promoM} months without a promotion.`; if (p.over >= 3) return `${n} has worked after hours for ${p.over} weeks in a row.`; if (isHipo(p) && p.promoM >= 24) return `${n} is rated ${rt(p.now)}, with ${p.promoM} months since the last promotion.`; if (prev(p) - cur(p) >= 1) return `${n}'s rating moved from ${rt(prev(p))} to ${rt(cur(p))} this cycle.`; if (behind(p)) return `${n} is on day ${p.joined} and needs a stronger start.`; if (p.leave > 180) return `${n} has not taken leave in ${Math.round(p.leave / 30)} months.`; if (p.mgrChg != null && p.mgrChg <= 90) return `${n} moved to a new manager ${p.mgrChg} days ago.`; if (p.recog > 180) return `${n} has not been recognised in ${Math.round(p.recog / 30)} months.`; if (p.compa < .9) return `${n} is paid at ${Math.round(p.compa * 100)}% of the band.`; return `A regular check-in keeps ${n} supported.`; }
const tog = (k, v) => { S.x[k] = S.x[k] === v ? null : v; render(); };
const moreBtn = (k, n) => n > 0 || S.x[k] ? `<button class="link" style="margin-top:6px" ${on(() => { S.x[k] = !S.x[k]; render(); })}>${S.x[k] ? "Show less" : `+${n} more`}</button>` : "";
const isoD = d => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const VERB = { "Stay conversation": "hold a stay conversation with", "Growth or pay case": "prepare a growth or pay case for", "Growth plan": "agree a growth plan with", "Workload rebalance": "rebalance the workload of", "Coach the manager": "coach the manager of", "Name a successor": "name a successor for", Recognise: "recognise", "E2P plan": "agree an improvement plan with", "Assign a buddy": "assign a buddy to", "Plan leave": "plan leave with", "Wellbeing check-in": "check in with", "Check-in on performance": "check in with", "Nudge manager and employee": "plan leave with", "Team mood check": "check in with", "Pay review": "review pay for", Other: "check in with" };

const topBox = l => { const c = {}; l.forEach(p => c[p.box] = (c[p.box] || 0) + 1); const t = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return t ? boxOf(t[0]).n : ""; };
const confCombo = c => c.n.startsWith("Increment letter") || c.n.startsWith("IJP declined");
function patternOf(p) { if (isUnhappy(p)) return "Unhappy Star"; const c = combosOf(p).find(c => prioKey() === "hrbp" || !confCombo(c)); return c ? COMBO_SHORT(c) : flight(p) === "High" ? "High flight risk" : behind(p) ? "Slow start" : isLopo(p) ? "Low performance" : flight(p) === "Medium" ? "Watch" : "Stable"; }
const supernova = p => segKey(p) === "HH";

/* ---------- one message window: nudge, email or both ---------- */
/* opens a filled-in Outlook email; the person presses Send there. Returns false if the window was blocked */
const mailUrl = (to, subj, body) => `https://outlook.office.com/mail/deeplink/compose?${emailOf(to) ? `to=${encodeURIComponent(emailOf(to))}&` : ""}subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
function openMail(to, subj, body) { const href = mailUrl(to, subj, body), w = window.open(href, "_blank"); if (w) { try { w.opener = null; } catch (x) { } return true; } setTimeout(() => { S.modal = { type: "blocked", href, text: `To: ${to}\nSubject: ${subj}\n\n${body}` }; render(); }, 30); return false; }
const lastMsg = k => S.msgs.find(m => m.key === k);
/* who gets what: people who can sign in to FieldSense get the nudge in their Actions list and on Teams; everyone else only on Teams */
const hasLogin = n => !!emailOf(n) && (HRBPS.includes(n) || CXOS.some(c => c.n === n) || BOXES.some(b => b.owner === n) || directsOf(n).length > 0);
const onTeams = n => !!emailOf(n);
const msgHow = m => [m.fs && "FieldSense", m.tm && "Teams opened", m.em && "Outlook opened"].filter(Boolean).join(", ");
const msgChip = k => { const m = lastMsg(k); return m ? chip(`${m.fs || m.tm ? "Nudge" : "Email"} to ${m.to} · ${msgHow(m)} · ${m.at}`, "g") : ""; };
function openTeams(to, text) { const href = teamsLink(to, text), w = window.open(href, "_blank"); if (w) { try { w.opener = null; } catch (x) { } return true; } return false; }
const compose = o => { S.modal = { type: "msg", ch: "nudge", ...o }; render(); };
const msgBtn = (o, cls = "btn ghost sm") => `<button class="${cls}" ${on(() => compose(typeof o === "function" ? o() : o))}>${ic("chat", 13)}Nudge / email</button>`;
const meName = () => ROLE().who;
const people2 = (...l) => [...new Set(l.filter(realName))].filter(n => n !== ROLE().who);
/* a draft for a person; HRBP-only signals never enter the text */
const personMsg = (p, key, act) => ({ key, title: `About ${p.name}`, toOpts: people2(p.mgr, boxOf(p.box).owner, S.role === "hrbp" ? "" : boxOf(p.box).hrbp).filter(n => n !== p.name), subj: `${act === "Other" ? "Check-in" : act}: ${p.name}`, ask: `Could you please ${VERB[act] || "check in with"} ${p.name} this week?`, why: msgReason(p) });
function queueMsg(q) { const key = q.id;
  if (q.log && q.log.conf) return { key, title: "Confidential case", toOpts: ["HRBP Lead"], subj: "Confidential case past its due date", ask: "Could you please help me close a confidential case that is past its due date?", why: "Details stay with the HRBP." };
  if (q.log) { const t = TP.find(x => x.id === q.log.tp), d = tdue(q.log); return { key, title: q.t, toOpts: people2(q.p && q.p.mgr, q.p && boxOf(q.p.box).owner, q.p && q.p.name), subj: `${t.n}: ${q.log.emp}`, ask: `Could you please help close "${t.n}" for ${q.log.emp}?`, why: d < 0 ? `It is ${-d} days past its due date.` : d === 0 ? "It is due today." : `It is due in ${d} days.`, self: q.p && { name: q.p.name, subj: "A quick catch-up", ask: "Could we please find 20 minutes to talk this week?", why: "I would like to hear how things are going for you." } }; }
  if (q.k === "Manager coaching") return { key, title: q.t, toOpts: people2(q.p.name, q.p.mgr), subj: "Time to talk about your team", ask: "Could we please meet this week to talk about how your team is doing?", why: "I would like to agree one or two things we can do together." };
  const priv = /^[QW]/.test(q.id); return { ...personMsg(q.p, key, priv ? "Other" : "Stay conversation"), why: priv ? "A regular check-in would help. I can share more when we speak." : msgReason(q.p) }; }
const stuckMsg = w => w.on === meName() ? { key: w.id, title: `${w.item} (waiting on you)`, toOpts: people2(w.who), subj: `Your request: ${w.item}`, ask: `I have seen your request "${w.item}" and will reply this week.`, why: `Sorry for the ${w.days}-day wait.` } : ({ key: w.id, title: w.item, toOpts: people2(w.on, (P_(w.on) || {}).mgr, (P_(w.who) || {}).mgr), subj: `Waiting on you: ${w.item}`, ask: `Could you please help unblock "${w.item}" for ${w.who}?`, why: `It has been waiting for ${w.days} day${w.days === 1 ? "" : "s"}.`, meet: 1 });
Object.assign(MODAL9, {
  msg(m) { m.toOpts = m.toOpts.filter(n => n !== "HRBP Lead" || m.toOpts.length === 1); if (!m.toOpts.length) m.toOpts = ["HRBP Lead"]; if (!m.toOpts.includes(m.to)) m.to = m.toOpts[0];
    const x = m.self && m.self.name === m.to ? m.self : m, hi = m.to === "HRBP Lead" ? "there" : first(m.to), log = !m.teams && hasLogin(m.to), tms = onTeams(m.to), nud = m.ch !== "email" && (log || tms), mail = m.ch !== "nudge" || !nud;
    if (!m.base) m.base = m.subj; if (!m.sd) m.subj = x === m ? m.base : x.subj; if (!m.dirty) m.body = `Hi ${hi},\n\n${x.ask}\n${x.why}`; if (!m.td) m.tbody = `Hi ${hi}, ${x.ask[0].toLowerCase() === "i" && x.ask[1] === " " ? x.ask : x.ask[0].toLowerCase() + x.ask.slice(1)} ${x.why} Thank you.`;
    const send = () => { const tm = nud && tms && openTeams(m.to, m.tbody), tb = nud && tms && !tm, em = mail && !(nud && tms) && openMail(m.to, m.subj, m.body), fs = nud && log; S.modal = null;
      const rec = { id: "M" + Date.now(), key: m.key, from: ROLE().who, to: m.to, text: m.subj, body: nud ? m.tbody : m.body, fs, tm, em, at: fmtD(TODAY), st: "Open" };
      if (fs) HOOK.addAction({ title: `Nudge: ${m.subj}`, category: "Nudge", owner_email: emailOf(m.to), emp_id: null, emp_name: null, context: `From ${ROLE().who} · ${m.tbody}` }).then(id => { rec.aid = id; persist(); }).catch(e => { rec.fs = false; persist(); render(); toast("Nudge not saved in FieldSense: " + e.message); });
      if (fs || tm || em) { S.msgs.unshift(rec); audit(`${nud ? "Nudge" : "Email"} (${msgHow(rec)}) → ${m.to}: ${m.subj}`); }
      const out = () => S.outbox.unshift({ id: "D" + Date.now(), to: m.to, subj: m.subj, body: m.body, by: meName(), at: fmtD(TODAY), st: "Sent", ol: 1 }); if (em) out();
      /* a browser allows one new window per click, so the email is a second click */
      if (tb) S.modal = { type: "blocked", href: teamsLink(m.to, m.tbody), text: m.tbody, note: fs ? "The nudge is in FieldSense. The Teams message was not sent." : "Nothing was sent.", next: mail ? { m, rec, out } : null }; else if (mail && nud && tms) S.modal = { type: "step2", m, rec, out };
      persist(); render(); if (tm) toast(`${fs ? "Nudge added in FieldSense. " : ""}Teams opened: press Send there.`); else if (em) toast("Opened in Outlook. Press Send there."); else if (fs && !tb) toast(`Nudge sent to ${m.to} in FieldSense`); };
    const hint = [nud ? (log && tms ? `The nudge is added to ${esc(m.to)}'s Actions list in FieldSense, and Teams opens with this message.` : log ? `The nudge is added to ${esc(m.to)}'s Actions list in FieldSense.` : m.teams ? "Teams opens with this message." : `${esc(m.to)} is not a manager, so the nudge goes only through Teams.`) : m.ch !== "email" ? `No email address is on record for ${esc(m.to)}, so add it in Outlook.` : "", mail ? (nud && tms ? "A second click then opens the email in Outlook." : "Outlook opens with the email filled in.") : "", (nud && tms) || mail ? "Nothing goes out until you press Send there." : ""].filter(Boolean).join(" ");
    const lab = !nud ? "Open in Outlook" : (log ? "Send nudge" : "") + (tms ? (log ? " & open Teams" : "Open in Teams") : "") + (mail && !tms ? " & open Outlook" : "");
    return mwrap(m.teams ? "Send to the HRBP" : "Send a nudge or email", `<p class="sm"><b>${esc(m.title)}</b></p><div class="form2"><label class="fl"><span class="sec-t">Send as</span>${seg(m.teams ? [["email", "Email"], ["nudge", "Teams"], ["both", "Both"]] : [["nudge", "Nudge"], ["email", "Email"], ["both", "Both"]], m.ch, v => { m.ch = v; })}</label><label class="fl"><span class="sec-t">To</span>${sel(m.to, m.toOpts, v => { const re = /^Hi [^,\n]+,/, h = `Hi ${v === "HRBP Lead" ? "there" : first(v)},`; m.to = v; if (m.self) { m.dirty = m.td = 0; } m.body = m.body.replace(re, h); m.tbody = m.tbody.replace(re, h); }, "To")}</label></div>
      ${nud ? `<label class="fl"><span class="sec-t">${tms ? "Teams message" : "Message"}</span><textarea class="ta" style="min-height:92px" aria-label="Teams message" data-in="${hid(e => { m.tbody = e.target.value; m.td = 1; })}">${esc(m.tbody)}</textarea></label>` : ""}
      ${mail ? `<label class="fl"><span class="sec-t">Email subject</span><input class="inp wide" value="${esc(m.subj)}" data-in="${hid(e => { m.subj = e.target.value; m.sd = 1; })}"></label><label class="fl"><span class="sec-t">Email</span><textarea class="ta tall" style="min-height:150px" aria-label="Message" data-in="${hid(e => { m.body = e.target.value; m.dirty = 1; })}">${esc(m.body)}</textarea></label>` : ""}
      <p class="xs muted">${hint}</p><div class="mf"><button class="btn ghost sm" ${on(() => { S.modal = null; render(); })}>Cancel</button><button class="btn sm" ${on(send)}>${lab}</button></div>`); },
  step2(q) { return mwrap("Now the email", `<p class="sm">Teams is open with your message for <b>${esc(q.m.to)}</b>. Press Send there, then open the email here.</p><div class="mf"><button class="btn ghost sm" ${on(() => { S.modal = null; render(); })}>Skip the email</button><button class="btn sm" ${on(() => { S.modal = null; if (openMail(q.m.to, q.m.subj, q.m.body)) { q.rec.em = true; if (!S.msgs.includes(q.rec)) S.msgs.unshift(q.rec); q.out(); persist(); toast("Opened in Outlook. Press Send there."); } render(); })}>Open in Outlook</button></div>`); },
  blocked(m) { return mwrap("Your browser blocked this window", `<p class="sm">Outlook or Teams could not open from here. Allow pop-ups for FieldSense, or copy this link.</p><textarea class="ta" readonly aria-label="Link" onclick="this.select()">${esc(m.href)}</textarea>${m.text ? `<div class="sec-t">Or copy the message</div><textarea class="ta tall" style="min-height:150px" readonly aria-label="Email text" onclick="this.select()">${esc(m.text)}</textarea><p class="xs muted">${esc(m.note || "Nothing was sent.")}</p>` : ""}${m.next ? `<div class="mf"><button class="btn sm" ${on(() => { S.modal = { type: "step2", ...m.next, tb: 1 }; const q = S.modal; S.modal = null; if (openMail(q.m.to, q.m.subj, q.m.body)) { q.rec.em = true; if (!S.msgs.includes(q.rec)) S.msgs.unshift(q.rec); q.out(); persist(); } render(); })}>Open the email in Outlook</button></div>` : ""}`); },
  metric(m) { const b = boxOf(m.id), M = METRIC[m.k], see = S.role !== "mgr", L = (see ? BOXES : [b]).filter(x => known(x[m.k])).sort((x, y) => y[m.k] - x[m.k]), mx = Math.max(1, ...L.map(x => x[m.k]));
    return mwrap(`${M.n} · ${esc(b.n)}`, `<p class="sm">${M.d}</p><p class="xs muted"><b>Source:</b> ${M.s}</p><div class="hb mt">${L.map(x => `<div class="r ${x === b ? "me2" : ""}"><span class="l">${esc(x.n)}</span><span class="tr"><span class="f" style="width:${x[m.k] / mx * 100}%"></span></span><span class="vv">${M.f(x[m.k])}</span></div>`).join("") || `<p class="empty">Not connected yet: this number is not in the database.</p>`}</div>`); },
  vrep(m) { const b = boxOf(m.id), c = CALIB.find(x => x.box === b.id), l = membersOf(b.id), lo = l.filter(isLopo), dr = l.filter(p => prev(p) - cur(p) >= 1), up = l.filter(p => cur(p) > prev(p)), none = l.filter(p => !known(cur(p))).length;
    const row = (t, a) => `<div><span class="sm">${t}</span><span class="sm">${a.length ? plinks(a, 6) : `<span class="faint">None</span>`}</span></div>`;
    return mwrap(`${m.cal ? "Calibration" : "Vriddhi report"} · ${esc(b.n)}`, `<p class="xs muted">Box owner ${esc(b.owner)} · ${CY.now} · ${l.length} people${none ? ` · ${none} without a rating` : ""}</p>${m.cal && c ? `<div class="sec-t">Before calibration (1→5)</div>${distBar(c.pre)}<div class="sec-t">After calibration (1→5)</div>${distBar(c.post)}<p class="sm"><b>${c.moved}</b> rating${c.moved === 1 ? "" : "s"} moved in calibration.</p>` : `<div class="sec-t">Rating distribution (1→5)</div>${distBar(ratingDist(l))}`}<div class="sec-t" style="margin-top:10px">${HAS.prev ? `${CY.prev} to ${CY.now} changes` : "People to watch"}</div><div class="rows">${HAS.prev ? row("Rating up", up) + row("Rating down by 1 or more", dr) : ""}${row("Low performers", lo)}</div>${HAS.prev ? "" : `<p class="xs faint">${esc(needs("prev"))} to show rating changes.</p>`}<button class="btn ghost sm" ${on(() => drill(b.n, "Vriddhi report", l))}>See everyone in the box</button>`); },
  assign(m) {
    const dr = dashRole(), bxs = m.boxes || [], base = m.people.length ? m.people : bxs.length ? [] : m.add ? scoped(["cxo", "mgr", "hrbp"].includes(S.dash) ? S.dash : "hrbp").ppl : [], pool = byRisk(base), picked = pool.filter(p => m.pick.includes(p.id));
    if (bxs.length && !m.bpick) m.bpick = bxs.map(b => b.id); const pb = bxs.filter(b => m.bpick.includes(b.id)), sc = scoped(["cxo", "mgr", "hrbp"].includes(S.dash) ? S.dash : "hrbp").ppl;
    const owners = [...new Set(bxs.length ? (pb.length ? pb : bxs).map(b => b.owner) : (picked.length ? picked : pool.length ? pool : sc).flatMap(p => [boxOf(p.box).owner, p.mgr]))].filter(n => realName(n) && n !== ROLE().who && !CXOS.some(c => c.n === n) && !(picked.length === 1 && picked[0].name === n));
    let toOpts = dr === "mgr" ? [...new Set([S.role === "admin" ? mgrName() : ROLE().who, ...owners.filter(n => reportsOf(n).length), boxOf((picked[0] || pool[0] || {}).box || (bxs[0] || {}).id).hrbp])].filter(realName) : [...owners]; if (!toOpts.length) toOpts = [realName(boxOf((picked[0] || sc[0] || {}).box).hrbp) || ROLE().who];
    m.to = m.to && toOpts.includes(m.to) ? m.to : toOpts[0]; m.kind = m.kind || m.kinds[0]; m.due = m.due || "7"; const by = fmtD(addD(+m.due)), names = nlist(picked, 99), mine = pb.filter(b => b.owner === m.to);
    const BV = { Recognise: "recognise the people behind this", "Share what works with other boxes": "share what is working with the other box owners", "Protect the key people": "make sure the key people here have a growth plan", "Workload rebalance": "rebalance the workload", "Coach the manager": "agree a coaching plan" }; const ask = picked.length ? `Could you please ${VERB[m.kind] || "take this forward for"} ${names} by ${by}?\n${picked.slice(0, 5).map(msgReason).join("\n")}` : bxs.length ? `${(mine.length ? mine : pb).map(b => b.n).join(", ")} ${boxLine(m, mine.length ? mine : pb)}\nCould you ${BV[m.kind] || "take this forward (" + m.kind.toLowerCase() + ")"} by ${by}?` : `Could you take this forward by ${by}: ${m.target}?`;
    if (!m.dirty) m.body = `Hi ${first(m.to || "")},\n\n${ask}`; const subj = `${m.kind}: ${picked.length ? names : bxs.length ? (mine.length ? mine : pb).map(b => b.n).join(", ") : m.target}`;
    const save = now => { addAction({ ...m, target: picked.length ? (names.length > 180 ? m.target : names) : m.target }, picked); S.modal = null; draftMail(m.to, subj, m.body, now); };
    return mwrap(dr === "cxo" ? "Delegate to a box owner or manager" : dr === "hrbp" ? "Assign & notify (draft for your approval)" : "Assign & notify", `<p class="sm"><b>${esc(m.target)}</b></p>
      ${bxs.length ? `<div class="fl"><span class="sec-t">Boxes · ${pb.length} selected</span><div class="pickl">${bxs.map(b => `<label class="pk"><input type="checkbox" ${m.bpick.includes(b.id) ? "checked" : ""} data-chg="${hid(e => { m.bpick = e.target.checked ? [...m.bpick, b.id] : m.bpick.filter(x => x !== b.id); render(); })}"> ${esc(b.n)} <span class="xs faint">Owner ${esc(b.owner)}</span></label>`).join("")}</div></div>`
        : pool.length ? `<div class="fl"><span class="sec-t">Employees · ${picked.length} selected</span><div class="pickl">${pool.slice(0, m.all ? 200 : 40).map(p => `<label class="pk"><input type="checkbox" ${m.pick.includes(p.id) ? "checked" : ""} data-chg="${hid(e => { m.pick = e.target.checked ? [...m.pick, p.id] : m.pick.filter(x => x !== p.id); render(); })}"> ${esc(p.name)} <span class="xs faint">${p.level} · ${esc(boxOf(p.box).n)} · ${esc(reasons(p, 1)[0] || "stable")}</span></label>`).join("")}</div></div>`
        : `<button class="link" style="margin:0" ${on(() => { m.add = 1; render(); })}>+ Add people</button>`}
      <div class="form2"><label class="fl"><span class="sec-t">${dr === "cxo" ? "Delegate to" : "Owner"}</span>${sel(m.to, toOpts, v => { m.to = v; }, "Owner")}</label><label class="fl"><span class="sec-t">Action</span>${sel(m.kind, [...new Set(m.kinds)], v => { m.kind = v; }, "Action")}</label><label class="fl"><span class="sec-t">Due in</span>${sel(m.due, [["3", "3 days"], ["7", "1 week"], ["14", "2 weeks"], ["30", "1 month"]], v => { m.due = v; }, "Due")}</label></div>
      <label class="fl"><span class="sec-t">Email to ${esc(m.to || "")}</span><textarea id="mbody" class="ta tall" data-in="${hid(e => { m.body = e.target.value; m.dirty = 1; })}">${esc(m.body)}</textarea></label>${m.dirty ? `<span class="xs muted">Your edits are kept. <button class="lk" ${on(() => { m.dirty = 0; render(); })}>Use the suggested text</button></span>` : ""}
      <div class="mf">${dr === "cxo" ? `<span class="xs faint" style="margin-right:auto">CXOs delegate; the box owner or manager acts.</span>` : ""}<button class="btn ghost sm" ${on(() => { S.modal = null; render(); })}>Cancel</button>${dr === "hrbp" ? `<button class="btn ghost sm" ${on(() => save(false))}>Save as draft</button>` : ""}<button class="btn sm" ${on(() => save(true))}>${dr === "hrbp" ? "Approve & open in Outlook" : "Open in Outlook"}</button></div>`);
  },
});
const boxLine = (m, l) => `${l.length === 1 ? "is" : "are"} on the "${m.target}" list${l.length === 1 && known(l[0].margin) ? ` (margin ${l[0].margin}%${known(l[0].energy) ? `, energy ${l[0].energy}` : ""})` : ""}.`;
/* a good result gets "build on it" actions, never a stay conversation */
const GOOD_ACTS = ["Recognise", "Share what works with other boxes", "Protect the key people", "Other"];
const actInsight = x => { const good = x.tone === "g" && !["now", "wrong"].includes((S.view || {}).tab); S.modal = null; actionThis(x.title, good ? (x.kind === "people" ? ["Recognise", "Growth plan", "Other"] : GOOD_ACTS) : x.acts, x.kind === "people" ? x.people : x.kind === "succ" ? x.roles.filter(p => !covered(p)) : []); if (x.kind === "boxes") S.modal.boxes = x.boxes; if (x.kind === "succ") { S.modal.kinds = ["Name a successor", "Other"]; } if (["people", "succ"].includes(x.kind)) S.modal.pick = byRisk(S.modal.people).slice(0, 3).map(p => p.id); render(); };

/* ---------- box detail ---------- */
const METRIC = {
  margin: { n: "Margin", f: v => v + "%", d: "What the box earns after its costs, as a share of its revenue. 20% or more is green, 12% to 20% is amber, under 12% is red.", s: "Bridge box structure" },
  rev: { n: "Revenue per head", f: v => `₹${v} L`, d: "Revenue of the box divided by the number of people in it. Under ₹30 L turns the box red.", s: "Bridge box structure" },
  energy: { n: "Energy", f: v => v, d: "How motivated the people in this box are, from 0 to 100. Under 55 is counted as strain.", s: "The source for this score is still to be decided." },
};
const PERFW = { g: "High", a: "Medium", r: "Low", n: "Not set" };
const pRow = p => `<button class="rk-row ${S.x.bxP === p.id ? "on" : ""}" ${on(() => { tog("bxP", p.id); })}>${av(p.name)}<span style="min-width:0"><b>${esc(p.name)}</b><span class="s">${esc(reasons(p)[0] || "Stable")}</span></span>${chip(patternOf(p), ragOf(p) === "n" ? "" : ragOf(p))}</button>`;
function personPanel(p) { const d = doFor(p); return `<div class="panel"><div class="ph"><h4>${esc(p.name)} · ${esc(patternOf(p))}</h4><button class="x" aria-label="Close details" ${on(() => { S.x.bxP = null; render(); })}>${ic("x", 13)}</button></div>
  ${whyHTML(p, 6)}<div class="facts"><span><b>${rt(cur(p))}</b> rating</span><span><b>${flight(p)}</b> flight risk</span><span><b>${band(p.compa)}</b> pay vs. band</span><span${p.crit || critSuggest(p) ? ` title="${esc(critWhy(p))}"` : ""}><b>${p.crit ? "Yes" : critSuggest(p) ? "Suggested by criteria" : "No"}</b> critical role</span><span>Manager <b>${esc(p.mgr || "–")}</b></span></div><div class="do">Next: ${esc(d[1])}</div>
  <div class="acts"><button class="btn sm" ${on(() => actionThis(p.name, [d[0], "Stay conversation", "Growth or pay case", "Workload rebalance", "Recognise", "Other"], [p]))}>${ic("bolt", 13)}${actLabel()}</button>${msgBtn(() => personMsg(p, "P" + p.id, d[0]))}<a class="btn ghost sm" href="${outlookLink(p.name)}" target="_blank" rel="noopener">${ic("cal", 13)}Book</a><button class="btn ghost sm" ${on(() => profile(p))}>Open page</button></div></div>`; }
function boxPanel(b) { const m = membersOf(b.id), paid = m.filter(p => known(p.compa)), lo = paid.filter(p => p.compa < .9), hi = paid.filter(p => p.compa > 1.1), mid = paid.filter(p => p.compa >= .9 && p.compa <= 1.1), by = [...BOXES].sort((x, y) => (x.rank ?? 1e9) - (y.rank ?? 1e9)), oth = by.filter(x => x !== b), see = S.role !== "mgr" && oth.length > 0 && HAS.margin, cw = oth.find(x => x.id === S.x.cmp) || (known(b.rank) && by[b.rank - 2]) || oth[0], l = byRisk(m), o = l.find(p => p.id === S.x.bxP);
  const say = boxRead(b).slice(0, 2), wn = x => known(x.rank) ? `#${x.rank} ${x.n}` : x.n;
  return card(`${esc(b.n)} in detail`, `Box performance: ${PERFW[boxRag(b)].toLowerCase()}${known(b.rank) ? ` · rank #${b.rank}` : ""} · owner ${esc(b.owner)}`, `<div class="sout">${say.map(q => `<div><b class="sm">${esc(q[1])}</b>${q[2] ? `<p class="sm muted">${esc(q[2])}</p>` : ""}</div>`).join("")}</div><div class="grid g2"><div><div class="sec-t">Team pay against the band</div>${!paid.length ? `<p class="empty">${esc(needs("compa"))}.</p>` : `<div class="split">${[["lo", lo, "underpaid"], ["in", mid, "in band"], ["hi", hi, "overpaid"]].map(([k, x, w]) => x.length ? `<button class="${k}" style="flex:${x.length}" ${on(() => drill(`${b.n} · ${w}`, "Team pay", x))} aria-label="${x.length} ${w}">${x.length}</button>` : "").join("")}</div><div class="lg1"><span><i style="background:#F4B1AD"></i>${lo.length} underpaid (under 90%)</span><span><i style="background:#9FDDBB"></i>${mid.length} in band</span><span><i style="background:#F7D39B"></i>${hi.length} overpaid (over 110%)</span></div>`}
      <div class="sec-t cmp-h"><span>What drives box performance</span>${see ? `<span class="xs">compared with ${sel(cw.id, oth.map(x => [x.id, wn(x)]), v => { S.x.cmp = v; }, "Compare with")}</span>` : ""}</div>${Object.entries(METRIC).map(([k, M]) => { const mx = Math.max(1, ...BOXES.map(x => x[k] || 0)), w = v => known(v) ? Math.max(3, v / mx * 100) : 0, f = v => known(v) ? M.f(v) : "–"; return `<button class="mrow" ${on(() => { S.modal = { type: "metric", id: b.id, k }; render(); })} title="Click for the source"><span>${M.n} <span class="faint">ⓘ</span></span><span class="b2"><i style="width:${w(b[k])}%"></i>${see ? `<i style="width:${w(cw[k])}%"></i>` : ""}</span><span class="xs"><b>${f(b[k])}</b>${see ? ` <span class="faint">vs ${f(cw[k])}</span>` : !known(b[k]) ? ` <span class="faint">not connected</span>` : ""}</span></button>`; }).join("")}<p class="xs faint">Energy = how motivated the people in the box are, 0 to 100. Click a bar for its meaning and source.</p></div>
    <div><div class="sec-t">People, most at risk first</div>${l.slice(0, S.x.bxAll ? 999 : 5).map(pRow).join("")}${l.length > 5 ? `<button class="link" ${on(() => { S.x.bxAll = !S.x.bxAll; render(); })}>${S.x.bxAll ? "Show fewer" : `Show all ${l.length}`}</button>` : ""}</div></div>${o ? personPanel(o) : ""}`, { id: "boxPanel" }); }
/* always the full grid: box performance down, employee performance across */
function boxVsEmp(all, one) { const inB = PEOPLE.filter(p => all.some(b => b.id === p.box) && !isTop(p)), ppl = inB.filter(p => known(perfVal(p))), unr = inB.length - ppl.length, C = [["L", "Low"], ["M", "Solid"], ["H", "High"]], RR = [["g", "High"], ["a", "Medium"], ["r", "Low"], ...(all.some(b => boxRag(b) === "n") ? [["n", "Unset"]] : [])], mr = one && boxRag(one);
  return `<div class="bve"><span></span>${C.map(c => `<span class="hh">${c[1]} employee performance</span>`).join("")}${RR.map(([r, n]) => { const bs = all.filter(b => boxRag(b) === r); return `<span class="yl"><b>${r === "n" ? "Box performance not set" : n + " box performance"}</b><small>${bs.slice(0, 6).map(b => esc(b.n)).join(", ") || "No boxes"}${bs.length > 6 ? ` +${bs.length - 6} more` : ""}</small></span>${C.map(([c, cn]) => { const g = ppl.filter(p => boxRag(boxOf(p.box)) === r && perfBand(p) === c), mine = one ? g.filter(p => p.box === one.id) : [], gap = (r === "r" && c === "H") || (r === "g" && c === "L");
    return `<div class="cell ${gap ? "gap" : ""} ${one ? (r === mr ? "sel" : "dim") : ""}" ${clk(() => drill(`${r === "n" ? "Box performance not set" : n + " box performance"} · ${cn.toLowerCase()} employee performance`, "Box vs. Employee Performance", one && r === mr ? mine : g))}><b>${one && r === mr ? num(mine.length) : num(g.length)}</b><span class="xs">${one && r === mr ? `in ${esc(one.n)} · ${g.length} in the row` : "people"}</span>${r === "r" && c === "H" ? `<span class="xs fl2">Strong people in a weak box</span>` : r === "g" && c === "L" ? `<span class="xs fl2">Low performers in a strong box</span>` : ""}</div>`; }).join("")}`; }).join("")}</div>${all.some(b => boxRag(b) === "n") || unr ? `<p class="xs faint" style="margin-top:8px">${[all.some(b => boxRag(b) === "n") ? "Box performance needs margin and revenue per head, which are not connected yet; an admin can set it by hand" : "", unr ? `${unr} ${unr === 1 ? "person" : "people"} without a rating not counted` : ""].filter(Boolean).join(" · ")}.</p>` : ""}`; }

/* ---------- HRBP plan as three cards ---------- */
const planStat = (r, v) => { S.planSt[r.id] = v; persist(); audit(`Plan: ${r.what} → ${v}`); render(); };
function planCards(h) { const P0 = planFor(h), stOf = r => S.planSt[r.id] || "Not started";
  return `<div class="grid g3 plan3">${[["Intervention", "One person who needs you now"], ["Action", "A task to finish"], ["Initiative", "Longer work with a whole box"]].map(([t, d]) => { const l = P0.filter(r => r.type === t).sort((a, b) => (stOf(a) === "Done") - (stOf(b) === "Done") || a.due - b.due), ex = S.x["pc" + t], op = l.filter(r => stOf(r) !== "Done").length;
    return card(`${t}s · ${op}`, d, `<div class="pcol">${l.slice(0, ex ? 99 : 3).map(r => `<button class="pe ${S.x.plan === r.id ? "on" : ""} ${stOf(r) === "Done" ? "done" : ""}" ${on(() => { tog("plan", r.id); })}><span style="min-width:0"><span class="pt">${esc(r.what)}</span><span class="s">${stOf(r) === "Not started" ? esc(r.owner) : esc(stOf(r))}</span></span><span class="xs ${r.due < TODAY ? "late" : "faint"}">${fmtD(r.due)}</span></button>`).join("") || `<p class="empty">All clear</p>`}</div>${l.length > 3 ? `<button class="link" ${on(() => { S.x["pc" + t] = !ex; render(); })}>${ex ? "Show fewer" : `Show all ${l.length}`}</button>` : ""}`, { cls: "pcard pc-" + t.toLowerCase() }); }).join("")}</div>${(() => { const r = P0.find(x => x.id === S.x.plan); return r ? planPanel(r) : ""; })()}`; }
function planPanel(r) { const e = S.planDue[r.id], p = r.p, st = S.planSt[r.id] || "Not started", lv = p && S.leave[p.id], burn = p && (p.over >= 3 || p.leave > 180), m = r.q ? queueMsg(r.q) : { key: r.id, title: r.what, toOpts: people2(...String(r.owner || "").split(" with ").map(n => n.trim()).filter(n => P_(n)), ...boxesOfHrbp(r.hrbp).map(b => b.owner)), subj: r.what, ask: `Could you please help with this: ${r.what}?`, why: /^From the connect/.test(r.why) ? "We agreed it in our last connect." : `It is due by ${fmtD(r.due)}.` };
  const setLv = o => { S.leave[p.id] = { from: isoD(addD(10)), days: "3", ...(S.leave[p.id] || {}), ...o }; persist(); };
  return card(esc(r.what), esc(r.why || ""), `${p ? whyHTML(p, 5) : ""}<div class="acts" style="margin-top:10px"><label class="persona">Status ${sel(st, PLANST, v => { S.planSt[r.id] = v; persist(); audit(`Plan: ${r.what} → ${v}`); }, "Status")}</label><label class="persona">Timeline <input type="date" class="dinp" aria-label="Timeline" value="${isoD(r.due)}" data-chg="${hid(ev => { const nv = ev.target.value; if (!nv || nv === isoD(r.due)) return; const o = S.planDue[r.id] || { hist: [] }; o.hist.push({ from: fmtD(r.due), to: fmtD(nv), who: ROLE().who, at: fmtD(TODAY) }); o.due = nv; S.planDue[r.id] = o; persist(); audit(`${r.what}: timeline → ${fmtD(nv)}`); render(); toast("Timeline changed and recorded"); })}"></label>${msgBtn(m, "btn sm")}<a class="btn ghost sm" href="${outlookLink(p ? p.mgr : m.toOpts[0] || r.hrbp, p ? "Catch-up · " + p.name : r.what)}" target="_blank" rel="noopener">${ic("cal", 13)}Book a meeting</a>${st === "Blocked" ? "" : `<button class="btn ghost sm" ${on(() => { S.planSt[r.id] = "Blocked"; persist(); S.modal = { type: "esc", about: r.what }; render(); })}>Blocked: escalate</button>`}${p ? `<button class="btn ghost sm" ${on(() => profile(p))}>Open page</button>` : ""}${msgChip(m.key)}</div>
    ${e ? `<div class="sec-t" style="margin-top:12px">Timeline changes</div>${e.hist.map(x => `<div class="sm">${esc(x.from)} → <b>${esc(x.to)}</b> <span class="faint">· ${esc(x.who)} · ${esc(x.at)}</span></div>`).join("")}` : ""}
    ${burn ? `<div class="do lvp"><span>Leave plan · last leave ${ago(p.leave)}</span><input type="date" class="dinp" aria-label="Leave from" value="${lv ? lv.from : isoD(addD(10))}" data-chg="${hid(ev => setLv({ from: ev.target.value }))}">${sel((lv || {}).days || "3", [["3", "3 days"], ["5", "5 days"], ["10", "2 weeks"]], v => setLv({ days: v }), "Leave length")}<button class="btn sm" ${on(() => { const L = S.leave[p.id] || { from: isoD(addD(10)), days: "3" }; compose({ key: "LV" + p.id, ch: "email", title: `Leave plan for ${p.name}`, toOpts: people2(p.mgr, p.name), subj: `Leave plan for ${p.name}`, ask: `Could you please agree ${L.days === "10" ? "2 weeks" : L.days + " days"} of leave for ${p.name} from ${fmtD(L.from)}?`, why: p.leave > 180 ? `The last leave was ${Math.round(p.leave / 30)} months ago.` : `There have been ${p.over} weeks of after-hours work.` }); })}>Draft to manager</button></div>` : ""}`, { cls: "ppanel", right: `<button class="x" aria-label="Close details" ${on(() => { S.x.plan = null; render(); })}>${ic("x", 13)}</button>` }); }

/* ---------- long tracker lists: closed until opened, with the summary in view ---------- */
const fopen = k => !!S.x["f" + k];
function foldCard(k, title, sub, body, bar, chips) { const o = S.x["f" + k]; return `<section class="card foldc ${o ? "open" : ""}" id="fold-${k}"><div class="ch" style="${o ? "" : "margin-bottom:0"}"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}${chips && chips.length && !o ? `<div class="fsum">${chips.map(c => chip(esc(c[0]), c[1])).join("")}</div>` : ""}</div><div class="acts" style="flex-wrap:nowrap">${bar || ""}<button class="btn ghost sm" aria-expanded="${!!o}" ${on(() => { S.x["f" + k] = !o; render(); })}>${o ? "Close" : "Open"} ${ic(o ? "up" : "dn", 13)}</button></div></div>${o ? body() : ""}</section>`; }

/* ---------- performance stage extras ---------- */
const PROMO_COLS = [
  { k: "old", h: "Old level", v: p => `<span class="sm">${esc(p.prevLevel || "–")}</span>` }, { k: "new", h: "New designation", v: p => `<b class="sm">${esc(p.title)}</b><div class="xs faint">${esc(p.level)}</div>` }, { k: "inc", h: "Increment", v: p => known(p.inc) ? `<b>${p.inc}%</b>` : `<span class="faint" title="Increments are not in the database yet">–</span>`, s: p => p.inc ?? -1 }];
const MIDCI_COLS = [
  { k: "c", h: "Comment", v: p => `<span onclick="event.stopPropagation()"><input class="inp" style="min-width:170px" placeholder="Add a comment" aria-label="Comment for ${esc(p.name)}" value="${esc(S.midC[p.id] || "")}" data-chg="${hid(e => { S.midC[p.id] = e.target.value; persist(); audit("Check-in comment: " + p.name); toast("Comment saved"); })}"></span>` },
  { k: "a", h: "", v: p => msgBtn(() => ({ key: "MC" + p.id, title: `Mid-cycle check-in: ${p.name}`, toOpts: people2(p.mgr, p.name), subj: `Mid-cycle check-in: ${p.name}`, ask: `Could you please complete the mid-cycle check-in for ${p.name} this week?`, why: "It is still open for this cycle.", self: { name: p.name, subj: "Your mid-cycle check-in", ask: "Could you please complete your mid-cycle check-in this week?", why: "It is still open for this cycle." } })) }];

/* ---------- nudges inside the Actions drawer ---------- */
const nudgeDone = a => a.st === "Done" || S.flagSt["NG" + a.id] === "Done";
const msgsTo = () => S.actions.filter(a => a.kind === "Nudge" && a.toMe && !nudgeDone(a));
const myActs = () => S.actions.filter(a => a.kind !== "Nudge");
function msgPanel() { const a = msgsTo(), b = S.msgs.filter(m => m.from === ROLE().who).slice(0, 12);
  return (a.length ? `<div><div class="sec-t">Nudges for you</div><div class="rows">${a.map(m => `<div><span><b class="sm">${esc(m.target)}</b><div class="xs faint">${esc(m.note || "")}</div></span><button class="btn ghost sm" ${on(() => { S.flagSt["NG" + m.id] = "Done"; persist(); audit("Nudge done: " + m.target); HOOK.doneAction(m.id).catch(() => { }); render(); })}>Done</button></div>`).join("")}</div></div>` : "")
    + (b.length ? `<div><div class="sec-t">Sent by you</div><div class="rows">${b.map(m => `<div><span><b class="sm">${esc(m.text)}</b><div class="xs faint">To ${esc(m.to)} · ${esc(m.at)} · ${msgHow(m)}</div></span>${chip(m.fs ? "In their Actions" : "Opened", "b")}</div>`).join("")}</div></div>` : ""); }
/* Outlook and Teams links: say so when a preview blocks the window */
function onOutLink(e) { const a = e.target.closest && e.target.closest('a[href^="https://outlook."],a[href^="https://teams."]'); if (!a) return; e.preventDefault(); const w = window.open(a.href, "_blank"); if (w) { try { w.opener = null; } catch (x) { } } else { const href = a.href; setTimeout(() => { S.modal = { type: "blocked", href }; render(); }, 30); } }
document.addEventListener("click", onOutLink, true);

/* two closed cards share a row; an open one takes the full width */
const fgrid = (ks, a, b) => `<div class="grid g2 fgrid ${ks.some(fopen) ? "any" : ""}">${a}${b}</div>`;
/* an org view behind a closed card: its tabs stay in sight, and choosing one opens it */
function orgFold(k, title, sub, ppl, bx, views) { const ov = fopen(k) ? orgView(ppl, bx, views) : null, hi = ppl.filter(p => flight(p) === "High").length;
  const bar = `<div class="seg">${ORG_VIEWS.filter(x => views.includes(x[0])).sort((a, b) => views.indexOf(a[0]) - views.indexOf(b[0])).map(x => `<button class="${ov && x[0] === (views.includes(S.orgView) ? S.orgView : views[0]) ? "on" : ""}" ${on(() => { S.orgView = x[0]; S.x["f" + k] = true; render(); })}>${x[1]}</button>`).join("")}</div>`;
  return foldCard(k, title, sub, () => ov.body, bar, [[`${hi} at high flight risk`, hi ? "r" : "g"], [`${ppl.filter(p => p.crit).length} critical`, "b"], [`${ppl.filter(isHipo).length} HiPos`, "v"]]); }
/* pattern buttons: live ones first, people open on click */
function patternFold(role, ppl, bx, key) { const all = patternsFor("all", role, ppl, bx), live = all.filter(r => r.n), zero = all.filter(r => !r.n), z = S.x["z" + key], cur_ = S.x["p" + key], r = all.find(x => x.name === cur_);
  return `<div class="ptabs">${[...live, ...(z ? zero : [])].map(x => `<button class="ptab ${x.name === cur_ ? "on" : ""} ${x.kind === "combo" ? "cmb" : ""} ${x.n ? "" : "zero"}" aria-expanded="${x.name === cur_}" ${on(() => { S.x["p" + key] = x.name === cur_ ? null : x.name; render(); })} ${patternTip(x)}><span>${esc(x.name)}</span><b>${x.n == null ? "–" : x.n}</b>${x.crit && x.crit.length ? `<i class="cdot" title="${x.crit.length} critical or HiPo">${x.crit.length}</i>` : ""}</button>`).join("")}${zero.length ? `<button class="ptab mz" ${on(() => { S.x["z" + key] = !z; render(); })}>${z ? "Show fewer" : `+${zero.length} ${zero.every(x => x.nd) ? "not connected" : zero.some(x => x.nd) ? "clear or not connected" : "all clear"}`}</button>` : ""}</div>${r ? `<div class="pbody">${patternBody(r, key)}</div>` : `<p class="xs faint" style="margin-top:8px">Click a pattern to see the people and what to do.</p>`}`; }

/* the Nudge buttons on the lifecycle and tracker pages use the same window */
const nudgeMsg = (p, k) => k === "emp" ? { key: "NE" + p.id, title: `Leave reminder for ${p.name}`, toOpts: people2(p.name), subj: "Planning some time off", ask: "Could you please plan some time off in the coming weeks?", why: "Your manager is aware and happy to help with dates." }
  : { key: "N" + k + p.id, title: k === "recog" ? `Recognise ${p.name}` : k === "leave" ? `Leave planning for ${p.name}` : `Follow-up for ${p.name}`, toOpts: people2(p.mgr), subj: k === "recog" ? `Recognise ${p.name}` : k === "leave" ? `Leave planning for ${p.name}` : `Follow-up for ${p.name}`, ask: k === "recog" ? `Could you please recognise ${p.name} for one specific piece of work?` : k === "leave" ? `Could you please agree leave dates with ${p.name} this month?` : `Could you please check in with ${p.name} this week?`, why: k === "recog" ? `${first(p.name)} has not been recognised in ${Math.round(p.recog / 30)} months.` : k === "leave" ? `${first(p.name)} has not taken leave in ${Math.round(p.leave / 30)} months.` : "A quick conversation would help." };
const stepMsg = (j, p) => ({ key: "OS" + j.name, title: `Onboarding step missed for ${j.name}`, toOpts: people2(p ? p.mgr : boxOf(j.box).owner), subj: `Onboarding step missed for ${j.name}`, ask: `Could you please close the missed onboarding step for ${j.name} this week?`, why: "It helps them settle in on time." });
const logMsg = l => { const t = TP.find(x => x.id === l.tp).n, d = tdue(l); return { key: "LG" + l.id, title: `${t} · ${l.conf ? "confidential case" : l.emp}`, toOpts: people2(l.hrbp), subj: `Please close: ${t}`, ask: `Could you please close "${t}" for ${l.conf ? "a confidential case" : l.emp}, or tell me what is blocking it?`, why: `It ${d < 0 ? "was" : "is"} due on ${fmtD(addD(d))}.` }; };

/* ================= Specific insight and analysis, worked out from the data =================
   Information = the fact. Insight = what stands out in it. Analysis = the likely reason and the next move. */

const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0, wc = t => String(t || "").split(/\s+/).length;
const lc1 = s => s && !/^HiPo/.test(s) ? s[0].toLowerCase() + s.slice(1) : s, uc1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const nlist = (l, n = 3) => { const x = l.map(p => p.name || p), m = x.slice(0, n), r = x.length - m.length; return r > 0 ? `${m.join(", ")} and ${r} more` : m.length > 1 ? m.slice(0, -1).join(", ") + " and " + m[m.length - 1] : m[0] || ""; };
const ofN = (n, N) => n === N ? (N === 1 ? "the one person" : N === 2 ? "both" : `all ${N}`) : `${n} of ${N}`;
const be = n => n === 1 ? "is" : "are", dueBy = (d = 7) => `by ${fmtD(addD(d))}`;
const orgP = () => PEOPLE.filter(p => !isTop(p));
const DRV = [
  ["drop", p => prev(p) - cur(p) >= 1, "had a rating drop this cycle", l => `ask ${nlist(l, 2)} what changed since ${CY.prev}`],
  ["load", p => p.over >= 3, "worked after hours for 3+ weeks", l => `move one deliverable off ${nlist(l, 2)}`],
  ["pay", p => p.compa < .9, "under 90% of the pay band", l => { const q = [...l].sort((a, b) => a.compa - b.compa); return `put ${nlist(q, 2)} into the next pay review (lowest: ${Math.round(q[0].compa * 100)}% of band)`; }],
  ["promo", p => p.promoM >= 24, "24+ months without a promotion", l => { const q = [...l].sort((a, b) => b.promoM - a.promoM); return `give ${nlist(q, 2)} a clear promotion date or a clear no`; }],
  ["leave", p => p.leave > 180, "had no leave for 6+ months", l => `fix leave dates with ${nlist([...l].sort((a, b) => b.leave - a.leave), 2)}`],
  ["mgr", p => p.mgrChg != null && p.mgrChg <= 90, "on a new manager for under 90 days", l => `have ${nlist([...new Set(l.map(bossOf))], 2)} hold a first career talk with ${nlist(l, 2)}`],
  ["recog", p => p.recog > 180, "without recognition for 6+ months", l => `recognise ${nlist(l, 2)} for one named piece of work`],
];
/* short phrases for one person; HRBP-only signals never appear here */
const WHYP = p => [p.over >= 3 && `${p.over} weeks of after-hours work`, p.promoM >= 24 && (isHipo(p) || p.promoM >= 30) && `${p.promoM} months without a promotion`, p.compa < .9 && `paid ${Math.round(p.compa * 100)}% of band`, prev(p) - cur(p) >= 1 ? `rating down from ${rt(prev(p))} to ${rt(cur(p))}` : isLopo(p) && `rated ${rt(cur(p))}`, p.leave > 180 && `no leave for ${Math.round(p.leave / 30)} months`, p.joined < 120 && behind(p) && `off track on day ${p.joined}`, p.mgrChg != null && p.mgrChg <= 90 && `a new manager ${p.mgrChg} days ago`, p.recog > 180 && `not recognised for ${Math.round(p.recog / 30)} months`, stuck3(p) && "rated 3 for three cycles", ...p.drivers.map(lcDrv)].filter(Boolean);
const lcDrv = d => lc1(String(d));
/* what is unusually common in a group compared with the whole company */
function drivers(list, skip = []) { const O = orgP(), N = list.length; return DRV.filter(d => !skip.includes(d[0])).map(d => { const l = list.filter(d[1]), base = pct(O.filter(d[1]).length, O.length); return { k: d[0], l, n: l.length, share: pct(l.length, N), base, t: d[2], mv: d[3] }; }).filter(d => d.n).sort((a, b) => b.share * (b.share / Math.max(5, b.base)) - a.share * (a.share / Math.max(5, a.base))); }
const verb = (d, n) => /^(under|24|on|not|without)/.test(d.t) ? `${be(n)} ${d.t}` : d.t;
function driverLine(list, skip) { const D = drivers(list, skip); const N = list.length, td = topDriver(list); if (!D.length) return td.length ? `Risk drivers on record: ${td.slice(0, 3).map(([d, n]) => N > 1 ? `${lc1(d)} (${n})` : lc1(d)).join(", ")}.` : "No cause is on record, so the reason has to come from a conversation."; const a = D[0], b = D[1];
  if (N === 1) return `${first(list[0].name)}: ${WHYP(list[0]).slice(0, 3).join(", ") || "no cause on record"}.`;
  return `${uc1(ofN(a.n, N))} ${verb(a, a.n)}, against ${a.base}% company-wide${b && b.share >= 40 ? `; ${ofN(b.n, N)} ${verb(b, b.n)}` : ""}.`; }
function clusterLine(list) { const N = list.length; if (N === 1) { const p = list[0]; return `${p.name}, ${p.title.replace(/ · .*/, "")} in ${boxOf(p.box).n}${realName(p.mgr) ? `, reports to ${p.mgr}` : ""}.`; }
  const e = Object.entries(list.reduce((c, p) => (c[p.box] = (c[p.box] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1]), b = boxOf(e[0][0]), n = e[0][1], size = membersOf(b.id).length;
  if (e.length > 1 && n > 1) return `${uc1(ofN(n, N))} sit in ${b.n} (${pct(n, size)}% of that box).`;
  const m = Object.entries(list.reduce((c, p) => (c[bossOf(p)] = (c[bossOf(p)] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0];
  if (e.length === 1) return m[1] > 1 ? `${uc1(ofN(m[1], N))} report to ${m[0]}; together they are ${pct(N, size)}% of ${b.n}.` : `They are ${pct(N, size)}% of ${b.n}, each under a different manager.`;
  return `Spread across ${nlist(e.map(x => boxOf(x[0]).n), 3)}, one each, so this is not a single-team problem.`; }
const personMove = p => { const hr = prioKey() === "hrbp"; if (hr && (p.health || p.incDl) && !isUnhappy(p)) return p.health ? `hold a private check-in with ${first(p.name)}` : `talk privately to ${first(p.name)} about growth and pay`; const d = doFor(p); return lc1(d[1]).replace(/ this week/g, "").replace(/^hold a stay conversation(.*)/, `hold a stay conversation with ${first(p.name)}$1`).replace(/^prepare a growth or pay case/, `prepare a growth or pay case for ${first(p.name)}`).replace(/^ask what changed this cycle/, `ask ${first(p.name)} what changed this cycle`).replace(/^recognise one/, `recognise ${first(p.name)} for one`).replace(/^keep the regular check-in/, `keep ${first(p.name)}'s regular check-in`).replace(/^move one deliverable/, `move one deliverable off ${first(p.name)}`).replace(/^agree leave dates/, `agree leave dates with ${first(p.name)}`).replace(/^agree a clear improvement plan/, `agree a clear improvement plan with ${first(p.name)}`).replace(/^assign a buddy/, `give ${first(p.name)} a buddy`); };
const startWith = list => { const p = byRisk(list)[0]; return `Start with ${p.name}${list.length > 1 ? ` (${WHYP(p).slice(0, 2).join(", ") || (isAtRisk(p) ? `${flight(p)} flight risk` : p.crit ? "critical role" : `rated ${rt(cur(p))}`)})` : ""}: ${prioKey() === "hrbp" && (p.health || p.incDl) && !isUnhappy(p) ? realName(boxOf(p.box).hrbp) || "the HRBP" : bossOf(p)} to ${personMove(p)} ${dueBy()}.${prioKey() === "hrbp" && p.incDl && !p.health && !isUnhappy(p) ? " Do not mention the letter." : ""}`; };
/* for a hover over any group of people */
function listRead(list, skip) { if (!list.length) return { s: "", a: "" }; const hi = list.filter(p => flight(p) === "High"), md = list.filter(p => flight(p) === "Medium"), D = drivers(list, skip);
  const head = hi.length ? `${nlist(hi, 2)} at High flight risk` : md.length ? `${nlist(md, 2)} at Medium flight risk` : "";
  const dl = D[0] && (D[0].share >= 40 || list.length <= 3 || !head) ? (list.length === 1 ? WHYP(list[0]).slice(0, 2).join(", ") : `${ofN(D[0].n, list.length)} ${verb(D[0], D[0].n)}`) : "";
  if (!head && !dl) { const lp = list.filter(isLopo); if (lp.length) return { s: `${uc1(ofN(lp.length, list.length))} rated under 2.5: ${nlist(lp, 2)}.`, a: startWith(lp) }; const t = [...list].filter(p => known(cur(p))).sort((a, b) => cur(b) - cur(a) || (b.promoM || 0) - (a.promoM || 0))[0], ns = list.every(p => flight(p) === "Not set"); if (!t) return { s: ns ? "No rating or risk score on record yet." : "Nobody is at High or Medium flight risk.", a: "" }; return { s: `${ns ? "No risk score on record yet." : "Nobody is at High or Medium flight risk."} Strongest: ${t.name}, rated ${rt(cur(t))}.`, a: t.promoM >= 12 && t.promoM < 24 ? `${first(t.name)} was last promoted ${t.promoM} months ago; agree the next step before 24 months.` : "" }; }
  return { s: uc1([head, dl].filter(Boolean).join("; ")) + ".", a: hi.length || md.length || list.some(isUnhappy) ? startWith(list) : D[0] ? `${uc1(D[0].mv(D[0].l))} ${dueBy(14)}.` : startWith(list) }; }
/* what stands out in a box, most important first: [weight, insight, analysis] */
function boxRead(b) { const m = membersOf(b.id), hc = m.length, hi = m.filter(p => flight(p) === "High"), od = pct(orgP().filter(p => flight(p) === "High").length, orgP().length), lv = m.filter(p => p.leave > 180), ov = m.filter(p => p.over >= 3), good = m.filter(p => cur(p) >= 4 && p.compa < .9), nos = m.filter(p => p.crit && !covered(p)), H = HIRES.filter(h => h.box === b.id), fin = H.filter(h => ["Final round", "Offer made", "Offer accepted"].includes(h.st)), o = [], W = (w, s, a) => o.push([w, s, a]);
  const own = ownerN(b);
  if (b.rev < 30) W(90, `Revenue per head is ₹${b.rev} L, ₹${30 - b.rev} L under the ₹30 L line${b.margin < 12 ? `, and margin is ${12 - b.margin} point${12 - b.margin === 1 ? "" : "s"} short of 12%` : ""}.`, `At ${hc} people the box needs ₹${(30 - b.rev) * hc} L more revenue to clear the line${hc > b.target ? `; moving out the ${hc - b.target} over target would lift it only to ₹${Math.round(b.rev * hc / b.target)} L` : ""}. ${own} to bring a plan ${dueBy(14)}.`);
  else if (b.margin < 12 && known(b.rev)) W(88, `Revenue per head is fine (₹${b.rev} L); margin of ${b.margin}% is what keeps it red.`, `This points to cost, not sales: ${own} to review what each account costs to serve ${dueBy(14)}.`);
  else if (b.margin < 20 && known(b.rev)) W(60, `Margin is ${20 - b.margin} points short of green, while revenue per head (₹${b.rev} L) already passes.`, `Cost is the lever, not more revenue. ${own} to pick one cost line to cut ${dueBy(14)}.`);
  if (hi.length) W(70 + pct(hi.length, hc), `${nlist(hi, 2)} ${be(hi.length)} at High flight risk${pct(hi.length, hc) > od * 1.3 ? `: ${pct(hi.length, hc)}% of the box, against ${od}% company-wide` : ` (${hi.length} of ${hc})`}.`, startWith(hi));
  if (ov.length >= 2) W(58 + ov.length, `${ov.length} of ${hc} work after hours for 3+ weeks${lv.length ? ` and ${lv.length} had no leave in 6 months` : ""}.`, `${own} to move one deliverable each off ${nlist(ov, 2)} ${dueBy()}.`);
  else if (lv.length >= 3) W(57, `${lv.length} of ${hc} had no leave in 6 months.`, `${own} to fix leave dates with ${nlist([...lv].sort((x, y) => y.leave - x.leave), 2)} ${dueBy()}.`);
  if (PSYCH[b.id] < 55) W(62, `Only ${PSYCH[b.id]}% say it is safe to raise a concern, against ${Math.round(avg(Object.values(PSYCH)))}% on average.`, `Risks here will surface late. The HRBP, ${realName(b.hrbp) || own}, to run a listening session ${dueBy(14)}.`);
  if (good.length) W(50 + good.length, `${nlist(good, 2)} ${be(good.length)} rated 4+ but paid under 90% of band.`, (() => { const g = [...good].sort((x, y) => x.compa - y.compa)[0], a = Math.round(mean(orgP().filter(q => cur(q) >= 4).map(q => q.compa)) * 100); return `Put ${g.name} first in the pay review: ${Math.round(g.compa * 100)}% of band, while people rated 4+ average ${a}%.`; })());
  if (b.target - hc >= 2) W(48 + b.target - hc, `${b.target - hc} short of its target of ${b.target}; ${fin.length ? `${fin.length} hire${fin.length === 1 ? "" : "s"} in the final stage` : "nobody in the final stage"}.`, fin.length ? `Close ${fin[0].pos} first (open ${fin[0].days} days).` : `${own} to restart hiring or lower the target.`);
  if (nos.length) W(40 + nos.length, `${nos.length} critical role${nos.length === 1 ? " has" : "s have"} nobody ready within a year: ${nlist(nos, 2)}.`, `${nos[0].name === b.owner ? bossOf(nos[0]) : own} to name a backup for ${nos[0].name} ${dueBy(30)}.`);
  const lp = m.filter(isLopo); if (lp.length) W(45 + lp.length, `${nlist(lp, 2)} ${be(lp.length)} rated under 2.5.`, `${own} to agree a clear improvement plan with ${nlist(lp, 2)} ${dueBy(14)}.`);
  if (!o.length) { const t = [...m].filter(p => known(cur(p))).sort((x, y) => cur(y) - cur(x))[0], risk = m.some(p => flight(p) !== "Not set"); W(1, !hc ? "Nobody is in this box today." : `${[known(b.margin) && `margin ${b.margin}%`, known(b.energy) && `energy ${b.energy}`, risk ? "nobody at High flight risk" : "no risk scores on record yet"].filter(Boolean).map((x, i) => i ? x : uc1(x)).join(", ")}.`, t ? `Protect ${t.name}, the highest rated here (${rt(cur(t))}).` : ""); }
  return o.sort((x, y) => y[0] - x[0]); }
const EXLINK = { Pay: ["under 90% of the pay band", p => p.compa < .9, "a pay review"], Workload: ["working after hours or without leave for 6 months", p => p.over >= 3 || p.leave > 180, "a workload reset"], Growth: ["24+ months without a promotion", p => p.promoM >= 24, "a career talk"], Manager: ["at High or Medium flight risk", p => isAtRisk(p), "a skip-level talk"], Onboarding: ["under 120 days in", p => p.joined < 120, "a check of every first-90-day step"], "Role mismatch": ["under 120 days in", p => p.joined < 120, "a role-fit check"] };
const longT = e => known(e.tenM) ? ` after ${e.tenM} month${e.tenM === 1 ? "" : "s"}` : "", themeT = e => e.theme && e.theme !== "Not recorded" ? e.theme.toLowerCase() : "";
function exitRead(ex) { const e = [...ex].sort((a, b) => b.crit + b.hipo - a.crit - a.hipo || b.when - a.when)[0], b = boxOf(e.box), k = EXLINK[e.theme], th = Object.entries(ex.reduce((c, x) => (c[x.theme] = (c[x.theme] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0], left = membersOf(b.id), own = ownerN(b);
  if (!k) { const risk = byRisk(left.filter(isAtRisk)); return [`${e.name} left ${b.n}${longT(e)}${themeT(e) ? ` (${themeT(e)})` : ""}${ex.length > 1 ? `; ${ex.length} exits in this list` : ""}.`, `The reason for leaving is not on record${risk.length ? `, but ${risk.length} of the ${left.length} people still in ${b.n} ${be(risk.length)} at High or Medium flight risk` : ""}.`, risk.length ? startWith(risk) : `${own} to ask the team about it in the next 1:1s.`]; }
  const same = byRisk(left.filter(k[1]));
  return [`${ex.length > 1 && th[1] > 1 ? `${th[1]} of ${ex.length} named ${th[0].toLowerCase()}. ` : ""}${e.name} left ${b.n}${longT(e)} and named ${e.theme.toLowerCase()}.`, same.length ? `The same issue is still there: ${same.length} ${same.length === 1 ? "person" : "people"} in ${b.n} ${be(same.length)} ${k[0]}.` : `Nobody else in ${b.n} shows the same issue today.`, same.length ? `${own} to offer ${nlist(same, 3)} ${k[2]} ${dueBy()}.` : `${own} to ask the team about it in the next 1:1s.`]; }
const exits0 = bx => { const e = EXITS.filter(x => bx.some(b => b.id === x.box)).sort((a, b) => b.when - a.when)[0]; return e ? `Latest exit: ${e.name}, ${boxOf(e.box).n}${longT(e)}${themeT(e) ? ` (${themeT(e)})` : ""}.` : "No exits in these boxes in 12 months."; };
function succRead(roles) { if (!roles.length) return null; const gap = byRisk(roles.filter(p => !covered(p))), note = "Named successors are not recorded yet, so cover is read from the leadership-readiness field.";
  if (!gap.length) return [`Every one of the ${roles.length} critical roles has cover within a year.`, note, `Name a successor for ${roles[0].name}'s role ${dueBy(30)}.`];
  const p = gap[0], soon = gap.filter(x => x.succ === "2y");
  return [`${gap.length} of ${roles.length} critical roles have no cover within a year. Most exposed: ${p.name}'s role in ${boxOf(p.box).n}${isAtRisk(p) ? `, as ${first(p.name)} is at ${flight(p)} flight risk` : ""}.`,
    `${soon.length ? `${soon.length} ${be(soon.length)} two years away: ${nlist(soon, 3)}. ` : ""}${note}`, `${bossOf(p)} to name one candidate for ${first(p.name)}'s role ${dueBy(30)}.`]; }
/* nothing in the list: say how close it is */

function zeroRead(x, ppl, bx) { const g = { repeat: () => { const c = bx.map(b => [b, EXITS.filter(e => e.box === b.id).length]).filter(c => c[1] === 1); return c.length ? [`${nlist(c.map(c => c[0].n), 3)} lost one person each in 12 months.`, `One more exit in any of them would flag it. ${exits0(bx)}`] : [exits0(bx)]; }, early: () => [exits0(bx), ppl.filter(p => p.joined < 120).length ? `${nlist(ppl.filter(p => p.joined < 120))} joined in the last 120 days: the group to watch.` : "No one here is in the first 120 days."], hotspot: () => { const b = [...bx].sort((a, b) => PSYCH[a.id] - PSYCH[b.id])[0]; return [`No box has two exits naming the manager.`, `${b.n} is the one to watch: only ${PSYCH[b.id]}% feel safe raising a concern.`, `${realName(b.hrbp) || "The HRBP"} to ask ${b.owner}'s team about it in the next connect.`]; }, psych: () => { const b = [...bx].sort((a, b) => PSYCH[a.id] - PSYCH[b.id])[0]; return [`Lowest is ${b.n} at ${PSYCH[b.id]}%; the flag starts under 55%.`]; }, heavy: () => { const b = [...bx].sort((a, b) => membersOf(b.id).filter(p => p.over >= 3).length - membersOf(a.id).filter(p => p.over >= 3).length)[0], n = membersOf(b.id).filter(p => p.over >= 3).length; return [`Closest is ${b.n}: ${n} of ${membersOf(b.id).length} working after hours. The flag starts at 3 people or ${S.cfg.th.overloadBox}%.`]; }, lowpay: () => { const b = [...bx].sort((a, b) => a.compa - b.compa)[0]; return [`Lowest is ${b.n} at ${Math.round(b.compa * 100)}% of band; the flag starts under ${Math.round(S.cfg.th.compaLow * 100)}%.`]; }, redbox: () => { const b = [...bx].sort((a, b) => a.margin - b.margin)[0]; return [`Closest to red is ${b.n}: margin ${b.margin}%, revenue per head ₹${b.rev} L.`]; }, well: () => [prioKey() === "hrbp" ? "No open wellbeing flag in your boxes." : "No check-in needed from you.", "", prioKey() === "hrbp" ? "Confirm with managers in the next connect; a flag needs a private check-in within 3 days." : "If you are worried about someone, speak to your HRBP first and never ask about health details."],
  stuck: () => { const w = STUCK.filter(w => ppl.some(p => p.name === w.who)).sort((a, b) => b.days - a.days)[0]; return w ? [`Longest wait is ${w.days} days: "${w.item}", on ${w.on}.`] : ["Nothing is waiting on anyone."]; }, themes: () => [exits0(bx)] }[x.id];
  if (g) return g(); const p = byRisk(ppl)[0]; return p && x.kind === "people" ? [`Nobody meets this today, out of ${ppl.length}.`, `Closest to watch: ${p.name}${WHYP(p).length ? ` (${WHYP(p).slice(0, 2).join(", ")})` : ""}.`] : ["Nothing in this scope today."]; }
function readFor(x, role, ppl, bx) { const L = x.people || [], B = x.boxes || [], id = x.id, zero = (x.people && !L.length) || (x.kind === "boxes" && !B.length) || (x.kind === "exits" && !x.exits.length);
  if (zero) { x.none = 1; return zeroRead(x, ppl, bx); }
  if (x.kind === "exits") return exitRead(x.exits);
  if (id === "succ") return succRead(x.roles) || ["No critical role in this scope."];
  if (id === "pipe") { const H_ = x.hires, old = [...H_].sort((a, b) => b.days - a.days)[0]; if (!old) return ["No open positions in these boxes."]; const c = Object.entries(H_.reduce((a, h) => (a[h.box] = (a[h.box] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1])[0], own = realName(boxOf(old.box).owner) || "The hiring manager";
    return [`${H_.length} open position${H_.length === 1 ? "" : "s"}${c[1] > 1 ? `, ${c[1]} of them in ${boxOf(c[0]).n}` : ""}.`, `Longest open: ${old.pos} in ${boxOf(old.box).n}, ${old.days} days. Interview stage is not in the database yet.`, old.days > 45 ? `${own} to decide on ${old.pos} ${dueBy()}: restart, re-scope or close it.` : `Keep ${old.pos} moving; it is still under 45 days.`]; }
  if (id === "stuck") { const W = (x.stuck || []).filter(w => w.days > 3), A = W.length ? W : x.stuck || []; if (!A.length) return zeroRead(x, ppl, bx); const t = Object.entries(A.reduce((c, w) => (c[w.on] = (c[w.on] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0], mine = A.filter(w => w.on === t[0]).sort((a, b) => b.days - a.days), alt = reportsOf(t[0]).filter(p => cur(p) >= 4 && p.over < 3).sort((a, b) => lvlN(b.level) - lvlN(a.level))[0], tot = mine.reduce((a, w) => a + w.days, 0);
    return [`${t[0]} is the bottleneck: ${ofN(mine.length, A.length)} ${mine.length === 1 ? "waits" : "wait"} on ${first(t[0])}, ${tot} waiting days in total.`, `${/approval|sign-off|access/i.test(mine.map(w => w.item).join()) ? "Approvals and access requests need one person's sign-off, so they queue" : "Reviews all go to one person, so they queue"}. Longest: "${mine[0].item}", ${mine[0].days} days, blocking ${mine[0].who}.`, `Clear that one first${alt ? `, then let ${alt.name} (${alt.level}, rated ${rt(cur(alt))}) approve routine items` : ", then name a second approver"}.`]; }
  if (id === "stages") { const J = STAGES.map(([i, n]) => ({ n, ...stageInfo(i, ppl, bx) })).filter(s => s.rag !== "g" && !s.nd && s.wrong.length).sort((a, b) => (a.rag === "r" ? 0 : 1) - (b.rag === "r" ? 0 : 1) || b.wrong.reduce((q, w) => q + w.n, 0) - a.wrong.reduce((q, w) => q + w.n, 0)), s = J[0]; if (!s) return ["No stage with data is slipping."]; const w = [...s.wrong].sort((a, b) => b.n - a.n); return [`${s.n} is the weakest stage: ${s.wrong.reduce((q, w) => q + w.n, 0)} open items.`, `Largest: "${w[0].t}" (${w[0].n})${w[1] ? ` and "${w[1].t}" (${w[1].n})` : ""}.`, stageMove(s.id, ppl, bx)]; }
  if (id === "ontime") { const bxs = new Set(bx.map(b => b.hrbp)), LL = LOGS.filter(l => bxs.has(l.hrbp)), S_ = STAGES.map(([i, n]) => { const q = LL.filter(l => TP.find(t => t.id === l.tp).st === i && tstat(l) !== "open"); return [n, q.length ? pct(q.filter(l => tstat(l) === "ontime").length, q.length) : null, q.length]; }).filter(q => q[1] != null).sort((a, b) => a[1] - b[1])[0], od = LL.filter(l => tstat(l) === "overdue").sort((a, b) => tdue(a) - tdue(b)); if (!S_) return null; return [S_[1] < 100 ? `${S_[0]} drags it down: ${S_[1]}% on time across ${S_[2]} touchpoint${S_[2] === 1 ? "" : "s"}.` : "Every stage is at 100%.", od.length ? `${od.length} overdue now; the oldest is "${TP.find(t => t.id === od[0].tp).n}" for ${od[0].conf ? "a confidential case" : od[0].emp}, ${-tdue(od[0])} days late.` : "Nothing is overdue now.", od.length ? `Close that one ${dueBy(2)}.` : "Keep the weekly review."]; }
  if (id === "themes") { const ex = EXITS.filter(e => bx.some(b => b.id === e.box)); return ex.length ? exitRead(ex) : zeroRead(x, ppl, bx); }
  if (x.kind === "boxes") { if (id === "boxok") { const b = [...B].sort((a, c) => c.margin - a.margin)[0], risk = B.map(q => [q, membersOf(q.id).filter(p => flight(p) === "High")]).sort((a, c) => c[1].length - a[1].length)[0], bad = bx.filter(q => boxRag(q) !== "g").sort((a, c) => a.margin - c.margin)[0]; return [`${b.n} leads: margin ${b.margin}%, ₹${b.rev} L per head${b.target > membersOf(b.id).length ? `, even at ${b.target - membersOf(b.id).length} under target` : ""}.`, risk[1].length ? `The threat is people, not money: ${nlist(risk[1], 2)} in ${risk[0].n} ${be(risk[1].length)} at High flight risk.` : `Nobody in these boxes is at High flight risk.`, bad ? `Have ${b.owner} walk ${bad.owner} through how ${b.n} prices and staffs work; ${bad.n} is at ${bad.margin}% margin.` : `Ask ${b.owner} to share what works.`]; }
    const key = { heavy: "after hours", lowpay: "pay", redbox: "head|margin", psych: "safe" }[id]; const worst = id === "redbox" ? [...B].sort((a, b) => a.margin - b.margin)[0] : id === "lowpay" ? [...B].sort((a, b) => a.compa - b.compa)[0] : id === "psych" ? [...B].sort((a, b) => PSYCH[a.id] - PSYCH[b.id])[0] : B[0], m = membersOf(worst.id);
    if (id === "redbox") { const r = boxRead(worst).find(q => q[0] >= 88), n = B.length, tot = B.reduce((a, b) => a + Math.max(0, 30 - b.rev) * membersOf(b.id).length, 0), lowM = B.filter(b => b.margin < 12); return [`${worst.n} is the furthest off: margin ${worst.margin}%, ₹${worst.rev} L per head.`, `${tot ? `Together ${n === 1 ? "it is" : "they are"} ₹${tot} L of revenue short of the ₹30 L-per-head line` : "Revenue per head passes the line"}${lowM.length ? `; ${nlist(lowM.map(b => b.n))} also miss${lowM.length === 1 ? "es" : ""} the 12% margin line` : ""}.`, r ? r[2] : `${worst.owner} to bring a margin plan ${dueBy(14)}.`]; }
    if (id === "lowpay") { const g = B.flatMap(b => membersOf(b.id)).filter(p => cur(p) >= 4 && p.compa < .92), hi = B.flatMap(b => membersOf(b.id)).filter(p => isAtRisk(p)); return [`${worst.n} is lowest at ${Math.round(worst.compa * 100)}% of band; the company average is ${Math.round(mean(BOXES.map(b => b.compa)) * 100)}%.`, `${hi.length} ${hi.length === 1 ? "person" : "people"} in ${B.length === 1 ? "it" : "these boxes"} ${be(hi.length)} at High or Medium flight risk${B.some(b => b.rev < 30) ? ", and low revenue per head leaves little room for a blanket rise" : ""}.`, g.length ? `Spend on people, not the whole box: ${nlist(byRisk(g), 3)} ${be(g.length)} rated 4+ and paid under 92% of band.` : `Nobody rated 4+ is underpaid, so review at the normal cycle.`]; }
    if (id === "heavy") { const ov = m.filter(p => p.over >= 3).sort((a, b) => b.over - a.over), st = STUCK.filter(w => w.box === worst.id && w.days > 3), f = m.filter(p => p.name !== worst.owner && p.over < 2 && cur(p) >= 3 && p.leave <= 180); return [`${worst.n}: ${ov.length} of ${m.length} work after hours, longest ${ov[0].name} at ${ov[0].over} weeks.`, `${m.length >= worst.target ? `The box is at its target of ${worst.target}, so this is not a vacancy problem` : `The box is ${worst.target - m.length} short of target`}${st.length ? `; ${st.length} item${st.length === 1 ? " is" : "s are"} stuck over 3 days` : ""}.`, `${uc1(dueBy())}, ${worst.owner} to ${f.length ? `move work from ${nlist(ov, 2)} to ${nlist(f, 2)}, who ${f.length === 1 ? "has" : "have"} room` : `push back one deliverable for ${nlist(ov, 2)}`}.`]; }
    if (id === "psych") { const q = m.filter(p => isAtRisk(p)); return [`${worst.n} is at ${PSYCH[worst.id]}%, against ${Math.round(avg(Object.values(PSYCH)))}% on average.`, `${q.length} of its ${m.length} people are at High or Medium flight risk, so some risks may be going unsaid.`, `${worst.hrbp} to run a listening session without ${worst.owner} in the room ${dueBy(14)}, then repeat the pulse in 6 weeks.`]; }
    const r = boxRead(worst); return [`${worst.n}: ${lc1(r[0][1])}`, r[1] ? r[1][1] : driverLine(m), r[0][2]]; }
  if (!L.length) return null;
  if (id === "lopo") { if (!HAS.prev) return [clusterLine(L), driverLine(L), `${bossOf(byRisk(L)[0])} to agree a clear improvement plan or an E2P decision with ${byRisk(L)[0].name} ${dueBy(14)}.`]; const nw = L.filter(p => !(prev(p) < 2.5)), od = L.filter(p => prev(p) < 2.5); return [clusterLine(L), nw.length && od.length ? `Two different cases: ${nlist(nw)} slipped this cycle; ${nlist(od)} ${be(od.length)} low for a second cycle.` : nw.length ? `${ofN(nw.length, L.length) === "the one person" ? "New this cycle" : "All new this cycle"}: rated 2.5 or more in ${CY.prev}, so something changed recently.` : `Low for two cycles in a row, so another check-in alone is unlikely to help.`, `${nw.length ? `Ask ${nlist(nw, 2)} what changed since ${CY.prev}` : ""}${nw.length && od.length ? "; a" : od.length ? "A" : ""}${od.length ? `gree an E2P decision for ${nlist(od, 2)}` : ""} ${dueBy(14)}.`]; }
  if (id === "drop") { const D = drivers(L, ["drop", "recog"]), none = L.filter(p => !DRV.some(d => ["load", "leave", "mgr"].includes(d[0]) && d[1](p))), big = L.filter(p => prev(p) - cur(p) >= 2); return [clusterLine(L), none.length > L.length / 2 ? `${uc1(ofN(none.length, L.length))} show no overload, leave gap or manager change on record, so the data does not explain it.` : `${driverLine(L, ["drop", "recog"])}`, big.length ? `Start with ${nlist(big, 2)}, who fell two points or more: ${bossOf(big[0])} to ask what changed ${dueBy()}.` : startWith(L)]; }
  if (id === "nogrowth") { const r = L.filter(p => isAtRisk(p)), p = byRisk(L)[0]; return [clusterLine(L), r.length ? `${nlist(r, 2)} ${be(r.length)} already at ${flight(r[0])} flight risk, so the missing plan matters most there.` : `None is at flight risk yet, so there is still time to do this well.`, `${bossOf(p)} to agree ${first(p.name)}'s next role and add it to the record ${dueBy()}${L.length > 1 ? `, then ${nlist(byRisk(L).slice(1), 2)}` : ""}.`]; }
  if (id === "dense") { const cr = ppl.filter(p => p.crit), lo = cr.filter(p => cur(p) < 4), r = L.filter(p => isAtRisk(p)), pay = L.filter(p => p.compa < .9); return [lo.length ? `${lo.length} critical role${lo.length === 1 ? " is" : "s are"} held by people rated under 4: ${nlist(lo, 3)}.` : clusterLine(L), r.length ? `Of the strong holders, ${nlist(r, 2)} ${be(r.length)} at flight risk.` : pay.length ? `None of the strong holders is at flight risk, but ${nlist(pay, 2)} ${be(pay.length)} paid under 90% of band.` : driverLine(L), `${lo.length ? `Coach ${byRisk(lo)[0].name} first (rated ${cur(byRisk(lo)[0])}) or name a stronger backup ${dueBy(30)}.` : startWith(L)}`]; }
  if (id === "quality") { const p = byRisk(L)[0], pr = L.filter(q => q.project); return [pr.length ? `${pr[0].name}: ${lc1(pr[0].project)}.` : clusterLine(L), driverLine(L), startWith(L)]; }
  if (id === "nj") { const p = byRisk(L)[0], miss = q => OSTEPS.filter(s => onbOf(q)[s[0]] === "miss").map(s => s[1].replace(/ \(.*/, "").toLowerCase()), all = L.flatMap(miss), t = Object.entries(all.reduce((c, m) => (c[m] = (c[m] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0]; return [L.map(q => `${q.name}, day ${q.joined}`).slice(0, 3).join("; ") + ".", t ? `Missed steps: ${nlist([...new Set(all)], 3)}${t[1] > 1 ? `. ${uc1(t[0])} was missed for ${ofN(t[1], L.length)}` : ""}.` : "Onboarding steps are not recorded yet, so ask about the first weeks directly.", `${bossOf(p)} to give ${first(p.name)} a buddy and reset the 90-day goals ${dueBy(3)}.`]; }
  if (id === "quiet") { const p = byRisk(L)[0]; return [clusterLine(L), L.length === 1 ? `Also on record: ${WHYP(p).slice(0, 2).join(", ") || "nothing else"}. Together these suggest an outside offer.` : driverLine(L), `Speak to ${first(p.name)} about growth and pay ${dueBy(3)}. Never mention the download.`]; }
  if (id === "well") return [prioKey() === "hrbp" ? `${L.length} open flag${L.length === 1 ? "" : "s"}, in ${nlist([...new Set(L.map(p => boxOf(p.box).n))])}.` : "A check-in is needed. Your HRBP has the details.", "", prioKey() === "hrbp" ? "Private check-in within 3 days; offer leave and counselling support." : "Speak to your HRBP first; never ask about health details."];
  if (id === "leave" || id === "stress") { const q = [...L].sort((a, b) => b.leave - a.leave), ov = L.filter(p => p.over >= 3), b = boxOf(Object.entries(L.reduce((c, p) => (c[p.box] = (c[p.box] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0][0]), inb = q.filter(p => p.box === b.id); return [clusterLine(L), `${ov.length ? `${uc1(ofN(ov.length, L.length))} also work after hours. ` : HAS.over ? "None is overloaded, so this looks like habit, not pressure. " : ""}Longest without leave: ${q[0].name}, ${Math.round(q[0].leave / 30)} months.`, `${b.owner === inb[0].name ? bossOf(inb[0]) : ownerN(b)} to stagger leave for ${nlist(inb.filter(p => p.name !== b.owner).length ? inb.filter(p => p.name !== b.owner) : inb, 3)}, dates agreed ${dueBy()}.`]; }
  return [clusterLine(L), driverLine(L), startWith(L)]; }
const ALAB = ["Pattern.", "Likely cause.", "What would move it."];
/* every insight is worked out from the data; one without its source keeps its "not connected" text */
function enrich(R, role, ppl, bx) { ["right", "wrong", "now"].forEach(k => R[k].forEach(x => { if (x.nd) { x.read = []; return; } let r = null; try { r = readFor(x, role, ppl, bx); } catch (e) { console.warn("[FieldSense] no analysis for", x.id, e); }
  r = (r || []).map(okT); if (r.some(Boolean)) x.analysis = r.map((t, i) => t && `<b>${(x.none ? ["Status.", "Watch.", "Next."] : ALAB)[i]}</b> ${esc(t)}`).filter(Boolean); x.read = r; })); return R; }
const insTip = x => tip(x.title, `${x.val}${x.unit ? " " + x.unit : ""} · ${x.why}`, (x.read || [])[0], (() => { const [, b, c] = x.read || [], j = [b, c].filter(Boolean).join(" "); return wc(j) <= 38 ? j : c || b || ""; })());
const tabTip = (n, big, k, top) => { const x = top[0], r = (x && x.read) || []; return tip(n, `${big} ${k === "right" ? "strength" : "item"}${big === 1 ? "" : "s"}${top.length ? `: ${top.slice(0, 3).map(x => `${x.title} ${x.val}`).join(" · ")}` : ", all clear"}`, x ? `${x.title}: ${r[0] || x.why}` : "", r[2] || r[1] || ""); };
/* lifecycle stage: the next move, with names */
function stageMove(id, ppl, bx) { const h = hrbpName(), bn = l => Object.entries(l.reduce((c, p) => (c[p.box] = (c[p.box] || 0) + 1, c), {})).sort((a, b) => b[1] - a[1])[0], hv = (l, t) => { if (!l.length) return ""; const e = bn(l), b = boxOf(e[0]); return `${ownerN(b)} to ${t} ${nlist(l.filter(p => p.box === b.id && p.name !== b.owner).length ? l.filter(p => p.box === b.id && p.name !== b.owner) : l, 3)} ${dueBy()}.`; };
  const r = { onb: () => { const l = ppl.filter(p => p.joined < 120 && (p.ramp === "behind" || p.connected === false)); return l.length ? `${bossOf(l[0])} to give ${l[0].name} (day ${l[0].joined}) a buddy ${dueBy(3)}.` : ""; }, perf: () => { const o = [[ppl.filter(p => p.goalOn.H2 === false), "get H2 goals set for"], [ppl.filter(p => p.revOn.H2 === false), "close H2 reviews for"], [ppl.filter(p => p.midci === false), "finish check-ins with"]].sort((a, b) => b[0].length - a[0].length)[0]; return hv(o[0], o[1]) || hv(byRisk(ppl.filter(p => p.crit && !p.growthPlan)), "agree a growth plan with"); }, eng: () => hv([...ppl.filter(p => p.leave > 180)].sort((a, b) => b.leave - a.leave), "fix leave dates with"), rew: () => { const l = ppl.filter(p => isHipo(p) && (p.promoM >= 24 || p.compa < .9)); return l.length ? hv(byRisk(l), "bring a promotion or pay case for") : hv(ppl.filter(p => p.recog > 180), "recognise"); }, conn: () => { const l = byRisk(ppl.filter(p => (p.crit || isHipo(p)) && ![...TALENTCON, ...S.tcon].some(t => t.emp === p.name))); return l.length ? `${h} to book connects with ${nlist(l, 3)} ${dueBy(14)}.` : ""; }, exit: () => { const e = EXITS.filter(e => bx.some(b => b.id === e.box)); return e.length ? exitRead(e)[2] : ""; } }[id]; return okT(r && r()) || "Nothing to act on this week."; }
const stageTip = s => { const w = [...s.wrong].sort((a, b) => b.n - a.n), { ppl, bx } = scopeFor("hrbp"); return tip(s.n, `${s.wrong.reduce((a, x) => a + x.n, 0)} open items${HAS.logs ? ` · ${s.logs.length} touchpoints tracked` : ""}`, w.length ? `Largest: ${w.slice(0, 2).map(x => `${x.t} (${x.n})`).join(", ")}.` : s.nd ? "Not connected yet: this stage has no data source." : "Nothing is slipping.", w.length ? stageMove(s.id, ppl, bx) : ""); };
const boxTip = b => { const s = boxStats(b), r = boxRead(b); return tip(`${b.n}${known(b.rank) ? ` · rank ${b.rank} of ${BOXES.length}` : ""}`, `${s.hc}${known(b.target) ? ` of ${b.target}` : ""} ${s.hc === 1 && !known(b.target) ? "person" : "people"} · owner ${b.owner}${known(b.margin) ? ` · margin ${b.margin}% · ₹${b.rev} L per head` : ""}`, r[1] && wc(r[0][1] + r[1][1]) <= 26 ? r[0][1] + " " + r[1][1] : r[0][1], r[0][2]); };
const ownerTip = b => { const s = boxStats(b), o = P_(b.owner), mates = BOXES.filter(x => P_(x.owner)), od = avg(mates.map(x => boxStats(x).perf)), r = boxRead(b), g = +(s.perf - od).toFixed(1); return tip(b.owner, `${b.n} · margin ${b.margin}% · team rating ${rt(s.perf)}${o && known(cur(o)) ? ` · own rating ${rt(cur(o))}` : ""}`, (() => { const t = g >= .2 ? "strong" : g <= -.2 ? "weak" : "mid", G = Math.abs(g); return b.margin >= 20 ? t === "strong" ? `Strong on both: margin ${b.margin}% and a team rated ${G} above the average box.` : t === "weak" ? `Healthy margin, but the team is rated ${G} below the average box.` : `Healthy margin (${b.margin}%) with an average-rated team, so the economics carry the box.` : t === "strong" ? `Good people, weak economics: rated ${G} above the average box on a ${b.margin}% margin.` : t === "weak" ? `Behind on both: margin ${b.margin}% and a team rated ${G} below the average box.` : `The team is average-rated, so the ${b.margin}% margin is a business problem more than a people one.`; })(), r[0][2]); };
const listTip = (t, info, l, skip) => { const r = listRead(l, skip); return tip(t, info, r.s, r.a); };
const flowTip = (d, l, joined) => { const m = fmtM(d); if (!l.length) return tip(`${joined ? "Joined" : "Left"} · ${m}`, "Nobody", "", ""); if (!joined) { const r = exitRead(l); return tip("Left · " + m, l.map(e => `${e.name} (${boxOf(e.box).n}, ${e.tenM} months)`).join(", "), r[1], r[2]); }
  const bad = l.filter(p => p.ramp === "behind" || p.connected === false), r = listRead(l); return tip("Joined · " + m, l.map(p => `${p.name} (${boxOf(p.box).n})`).slice(0, 4).join(", "), bad.length ? `${nlist(bad)} ${be(bad.length)} behind on the first 90 days.` : r.s, bad.length ? `${bossOf(bad[0])} to give ${first(bad[0].name)} a buddy ${dueBy(3)}.` : r.a); };
function rateTip(p, h, i) { const O = orgP().filter(q => q.level === p.level && q !== p).map(q => q.hist.find(y => y.cy === h.cy)).filter(Boolean), a = O.length ? avg(O.map(q => q.r)) : null, was = i ? p.hist[i - 1] : null, last = i === p.hist.length - 1, g = a == null ? 0 : +(h.r - a).toFixed(1), rm = p.roadmap;
  return tip(`${h.cy}: ${rt(h.r)} · ${rateN(h.r)}`, `${p.level} · ${p.title}`, uc1(`${was ? (h.r > was.r ? `Up from ${rt(was.r)}` : h.r < was.r ? `Down from ${rt(was.r)}` : `Same as ${was.cy}`) + "; " : ""}${a == null ? "no peers at this level" : g ? `${Math.abs(g)} ${g > 0 ? "above" : "below"} other ${p.level}s` : `level with other ${p.level}s`}.`), last && p.growthPlan && rm ? `Next: ${rm.next}.${rm.when ? ` ${rm.when}.` : ""}` : i ? `Best rating so far: ${rt(Math.max(...p.hist.slice(0, i + 1).map(q => q.r)))}.` : ""); }
function payTip(p) { if (!known(p.compa)) return tip("Pay vs. band", "Current fixed pay as a share of the salary-band midpoint for this level.", "Not connected yet.", ""); const c = Math.round(p.compa * 100), peers = orgP().filter(q => q !== p && known(q.compa) && known(cur(p)) && Math.round(cur(q)) === Math.round(cur(p))), a = peers.length ? Math.round(mean(peers.map(q => q.compa)) * 100) : null, up = Math.ceil((.9 / p.compa - 1) * 100);
  return tip("Pay vs. band", `${c}% of the band midpoint for ${p.level}. 100% is the middle; under 90% is low.`, a == null ? "" : `Others with a similar rating are at ${a}% on average, so ${first(p.name)} is ${c === a ? "level with them" : `${Math.abs(c - a)} points ${c < a ? "behind" : "ahead"}`}.`, c < 90 ? `A raise of ${up}% would bring ${first(p.name)} to 90% of band.` : c > 110 ? "Near the top of the band: the next step is a role change, not a raise." : cur(p) >= 4 && c < a ? "Close the gap in the next review." : "No pay action needed."); }
function heatTip(b, n, v, list) { if (n === "Lifecycle SLAs") { const nm = new Set(membersOf(b.id).map(p => p.name)), od = LOGS.filter(l => nm.has(l.emp) && tstat(l) === "overdue").sort((a, c) => tdue(a) - tdue(c)); return tip(`${b.owner} · ${n}`, `${v} overdue`, od.length ? `"${TP.find(t => t.id === od[0].tp).n}" for ${od[0].emp} is ${-tdue(od[0])} days late.` : "Every touchpoint is on time.", od.length ? `${realName(b.hrbp) || "The HRBP"} to close it with ${b.owner} ${dueBy(2)}.` : ""); }
  const skip = { Workload: [], Performance: [] }[n]; if (!list.length) return tip(`${b.owner} · ${n}`, "Score 0", n === "Wellbeing" && PSYCH[b.id] < 55 ? `No flags, but only ${PSYCH[b.id]}% feel safe raising a concern.` : `Nobody in ${b.n} is flagged.`, n === "Wellbeing" && PSYCH[b.id] < 55 ? `${realName(b.hrbp) || "The HRBP"} to ask about it in the next connect with ${b.owner}.` : ""); const r = listRead(list); if (n === "Wellbeing") return tip(`${b.owner} · ${n}`, `Score ${v}: ${list.length} open flag${list.length === 1 ? "" : "s"}`, "Raised by the HRBP and confidential.", "Private check-in within 3 days."); return tip(`${b.owner} · ${n}`, `Score ${v} from ${list.length} ${list.length === 1 ? "person" : "people"}: ${nlist(byRisk(list), 3)}`, n === "Workload" ? `${list.filter(p => p.over >= 3).length} working after hours, ${list.filter(p => p.leave > 180).length} without leave for 6 months.` : n === "Performance" ? `${list.filter(isLopo).length} rated under 2.5${HAS.prev ? `, ${list.filter(p => prev(p) - cur(p) >= 1).length} with a rating drop` : ""}.` : r.s, r.a); }
const nextDue = (h, sid) => { const l = LOGS.filter(l => l.hrbp === h && TP.find(t => t.id === l.tp).st === sid && tstat(l) === "open").sort((a, b) => tdue(a) - tdue(b))[0]; return l ? `Next due: "${TP.find(t => t.id === l.tp).n}" for ${l.conf ? "a confidential case" : l.emp}, ${fmtD(addD(tdue(l)))}.` : "Nothing is open in this stage."; };
function trkTip(x, sid, sn, v, LL) { const oth = HRBPS.filter(h => h !== x).map(h => { const q = LOGS.filter(l => l.hrbp === h && TP.find(t => t.id === l.tp).st === sid && tstat(l) !== "open"); return q.length ? pct(q.filter(l => tstat(l) === "ontime").length, q.length) : null; }).filter(q => q != null), oa = oth.length ? Math.round(avg(oth)) : null, late = LL.filter(l => tstat(l) !== "ontime"), od = late.filter(l => tstat(l) === "overdue").sort((a, b) => tdue(a) - tdue(b)); if (v == null) return tip(`${x} · ${sn}`, "No touchpoints closed yet", "", "");
  const N = l => TP.find(t => t.id === l.tp).n, W = l => l.conf ? "a confidential case" : l.emp; return tip(`${x} · ${sn}`, `${v}% on time · ${LL.length} touchpoint${LL.length === 1 ? "" : "s"}`, `${oa == null ? "" : v === oa ? `Level with the other HRBPs (${oa}%). ` : `${Math.abs(v - oa)} points ${v > oa ? "ahead of" : "behind"} the other HRBPs (${oa}%). `}${late.length ? `Missed: ${nlist([...new Set(late.map(N))], 2)}.` : "None missed."}`, od.length ? `Close "${N(od[0])}" for ${W(od[0])} first: ${-tdue(od[0])} days late.` : late.length ? `Closed late, not open. ${late.length > 1 && new Set(late.map(l => l.tp)).size === 1 ? "The same step slips each time, so fix the reminder." : "Watch the next one."}` : nextDue(x, sid));  }
const patInfo = r => r.people ? (r.n ? `${r.n} ${r.n === 1 ? "person" : "people"}: ${nlist(byRisk(r.people), 3)}` : "Nobody today") : r.atl ? (r.atl.length ? r.atl.map(a => `${boxOf(a.box).n}: ${a.n} asked to leave`).join(", ") : "No box today") : r.boxes ? (r.boxes.length ? nlist(r.boxes.map(b => b.n)) : "No box today") : (r.exits || []).length ? nlist(r.exits) : "None today";
const PSKIP = { "Unrecognised top performer": ["recog"], "Critical overload": ["load", "leave"], "Burnout spiral": ["load", "leave"], "Burnout & wellbeing": ["load", "leave"], "Growth & pay": ["promo", "pay"], Performance: ["drop"], Plateau: ["promo"], "Blocked ambition": ["promo"], "Growth stalled": ["promo"], "Bad transition": ["mgr"] };
function patRead(r) { if (!r.n) return { s: r.kind === "combo" && r.means.includes(":") ? `Fires on: ${lc1(r.means.split(":").slice(1).join(":").trim())}` : "", a: "" }; if (r.atl) { const b = boxOf(r.atl[0].box), l = membersOf(b.id).filter(p => isAtRisk(p)); return { s: `${l.length} of the ${membersOf(b.id).length} people still in ${b.n} are at High or Medium flight risk.`, a: `${ownerN(b)} to speak to the remaining team ${dueBy(14)}${l.length ? `, starting with ${byRisk(l)[0].name}` : ""}.` }; }
  if (r.good && r.people) return { s: clusterLine(r.people), a: `Name it in the next review, starting with ${[...r.people].sort((a, b) => cur(b) - cur(a))[0].name}.` };
  if (r.people) { const l = r.people; return { s: (l.length > 1 ? clusterLine(l) + " " : "") + (l.length > 1 ? driverLine(l, PSKIP[r.name]) : driverLine(l)), a: startWith(l) }; } if (r.boxes && r.boxes.length) { const q = boxRead(r.boxes[0]); return { s: q[0][1], a: q[0][2] }; } const e = exitRead(r.exits); return { s: e[0] + " " + e[1], a: e[2] }; }
const sigTip = x => { const n = x.s.n.replace("- HRBP generated signal", "").trim(), q = x.people && x.people.length ? { s: clusterLine(x.people), a: startWith(x.people) } : x.boxes && x.boxes.length ? { s: boxRead(x.boxes[0])[0][1], a: boxRead(x.boxes[0])[0][2] } : x.exits && x.exits.length ? { s: exitRead(x.exits)[1], a: exitRead(x.exits)[2] } : { s: "", a: "" }; return tip(n, `${patInfo({ ...x, n: x.n })}${x.s.src ? ` · from ${x.s.src}` : ""}`, x.good && x.people && x.people.length ? listRead(x.people).s : q.s, x.good && x.people && x.people.length ? `Name it in the next review, starting with ${[...x.people].sort((a, b) => cur(b) - cur(a))[0].name}.` : q.a); };
const ratingDist = l => [1, 2, 3, 4, 5].map(r => l.filter(p => known(cur(p)) && Math.max(1, Math.min(5, Math.round(cur(p)))) === r).length);
/* totals only: the email names nobody */
const vrepMail = b => { const l = membersOf(b.id).filter(p => known(cur(p))); return `Hi ${first(b.owner)},\n\nHere is the Vriddhi report for ${b.n} (${CY.now}, ${l.length} rated ${l.length === 1 ? "person" : "people"}).\nAverage rating: ${rt(avg(l.map(cur)))}.\nPeople at each rating, 1 to 5: ${ratingDist(l).join(", ")}.\n\nThe full report, with rating movements and the people to watch, is in FieldSense under Box Structure.`; };

snapRisk();
S.orgView = S.prefs.orgView || "box";
if (S.prefs.landing && canSee(S.prefs.landing)) S.route = S.prefs.landing;
if (!canSee(S.route)) S.route = (visTabs()[0] || { id: "settings" }).id;
S.dash = S.route;
render();
return {
  /* swap in fresh records without losing the page you are on */
  update(d) { load(d); snapRisk(); const byId = id => [...PEOPLE, ...STUBS].find(p => p.id === id); [S, ...S.hist].forEach(h => { if (h.view && h.view.people) h.view.people = h.view.people.map(p => byId(p.id)).filter(Boolean); if (h.view && h.view.boxes) h.view.boxes = h.view.boxes.map(b => boxOf(b.id)); }); S.comments = d.comments; S.actions = d.actions; if (!S.modal && !S.drawer && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) render(); },
  destroy() { dead = true; clearTimeout(toastT); document.onkeydown = null; document.removeEventListener("click", onOutLink, true); document.body.classList.remove("motion-off", "comp", "ovd", "ovm"); delete document.documentElement.dataset.theme; },
};
}
