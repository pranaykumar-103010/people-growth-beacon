// Reads the "HRBP- Emp list" workbook (sheets "Emp list" and "Box") into database rows.
// Anything unclear is left blank and listed for the admin; it is never guessed silently.
import { indianMobile } from "./phone";

export type SheetPerson = {
  emp_id: string; name: string; email: string | null; job_title: string | null; level: string | null;
  department: string; sub_vertical: string | null; joining_date: string; location: string | null;
  manager_email: string; rollup_manager_email: string | null; function_head_email: string | null;
  active: boolean; exit_date: string | null; job_status: string | null; last_working_day: string | null; resignation_type: string | null;
  box_name: string | null; box_owner_email: string | null; box_hrbp_email: string | null;
  h1_2026_rating: number | null; is_critical_role: boolean;
};
export type SheetPrivate = {
  emp_id: string; hrbp_rag: "green" | "amber" | "red" | null; flight_risk: "yes" | "no" | null; remarks: string | null; action_taken: string | null;
  action_status: string | null; last_connect: string | null; nj_rating: number | null;
  leaving_first_thought: string | null; leaving_trigger: string | null; leaving_could_have_changed: string | null;
};
/** The number an employee signs in with. */
export type SheetLogin = { emp_id: string; phone: string };
export type ParsedSheet = { people: SheetPerson[]; priv: SheetPrivate[]; logins: SheetLogin[]; notes: { title: string; items: string[] }[] };

type Raw = Record<string, unknown>;
export const UNASSIGNED = "unassigned@fieldassist.com";
const REQUIRED = ["Employee Number", "Full Name", "Email", "Date of Joining", "Job Status", "Department", "Manager", "Box Name", "Box HRBP", "H1 2026"];
const MOBILE = ["mobile number", "mobile no", "mobile no.", "mobile", "mobile phone", "phone number", "phone", "contact number"];
const key = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();
const text = (v: unknown): string | null => {
  const s = String(v ?? "").replace(/\u00a0/g, " ").trim();
  return !s || /^#(N\/A|REF!|VALUE!|NAME\?|DIV\/0!)$/i.test(s) ? null : s;
};
const levelNo = (v: unknown) => Number(/^L(\d+)$/i.exec(text(v) ?? "")?.[1] ?? -1);
const isoDate = (v: unknown): string | null => {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  // Excel day number
  if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const s = text(v);
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};
const tidy = (rows: Raw[]) => rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.replace(/\s+/g, " ").trim(), v])) as Raw);

export function parseEmployeeSheet(empRows: Raw[], boxRows: Raw[], today = new Date()): ParsedSheet {
  // Older copies call the manager column "Reporting To".
  const rows = tidy(empRows).filter((r) => text(r["Employee Number"]) && text(r["Full Name"])).map((r): Raw => ("Manager" in r ? r : "Reporting To" in r ? { ...r, Manager: r["Reporting To"] } : r));
  if (!rows.length) throw new Error('No employees found. The workbook needs a sheet called "Emp list".');
  const missing = REQUIRED.filter((c) => !rows.some((r) => c in r));
  if (missing.length) throw new Error(`These columns are missing from "Emp list": ${missing.join(", ")}`);

  const log = new Map<string, string[]>();
  const note = (title: string, item: string) => { const l = log.get(title) ?? []; if (!l.includes(item)) l.push(item); log.set(title, l); };
  const id = (r: Raw) => text(r["Employee Number"])!;
  const nm = (r: Raw) => text(r["Full Name"])!.replace(/\s+/g, " ");
  const tag = (r: Raw) => `${nm(r)} (${id(r)})`;
  const mail = (r: Raw) => { const e = text(r["Email"])?.toLowerCase() ?? null; return e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null; };
  const gone = (r: Raw) => key(r["Job Status"]) === "relieved";

  // One person listed twice under the same email: keep the permanent employee number.
  const permanent = (r: Raw) => /^F2K\d+$/i.test(id(r));
  const byMail = new Map<string, Raw[]>();
  rows.forEach((r) => { const e = mail(r); if (e) byMail.set(e, [...(byMail.get(e) ?? []), r]); });
  const skipped = new Set<Raw>();
  byMail.forEach((list, e) => {
    if (list.length < 2) return;
    const keep = list.filter(permanent).length === 1 ? list.find(permanent)! : list[0];
    list.filter((r) => r !== keep).forEach((r) => { skipped.add(r); note("Listed twice with the same email. Only one was kept", `${e}: kept ${id(keep)}, left out ${id(r)}`); });
  });
  const list = rows.filter((r) => !skipped.has(r));

  const byName = new Map<string, Raw[]>();
  list.forEach((r) => byName.set(key(r["Full Name"]), [...(byName.get(key(r["Full Name"])) ?? []), r]));
  /** Finds the one person a name refers to, or null. */
  const find = (name: unknown, what: string): Raw | null => {
    const n = text(name);
    if (!n) return null;
    let c = byName.get(key(n)) ?? [];
    if (!c.length) { note("Names that match nobody on the list. Left blank", `${n} (${what})`); return null; }
    if (c.length > 1) { const here = c.filter((r) => !gone(r)); if (here.length) c = here; }
    if (c.length > 1) {
      const leads = c.filter((r) => levelNo(r["Level"]) >= 4);
      if (leads.length !== 1) { note("Two people share this name. Left blank", `${n} (${what})`); return null; }
      note("Two people share this name. Used the more senior one", `${n}: used ${id(leads[0])}, ${text(leads[0]["Level"])}`);
      c = leads;
    }
    if (!mail(c[0])) { note("Named as a manager but has no email. Left blank", `${n} (${what})`); return null; }
    return c[0];
  };

  // HRBPs are written by first name; look only inside People & Culture.
  const hrTeam = list.filter((r) => key(r["Department"]) === "people & culture" && !gone(r));
  const hrbp = (v: unknown): string | null => {
    const n = key(text(v));
    if (!n) return null;
    const c = hrTeam.filter((r) => key(r["Full Name"]) === n || key(r["Full Name"]).split(" ")[0] === n);
    if (c.length !== 1) { note("HRBP names that match nobody in People & Culture. Left blank", String(text(v))); return null; }
    return mail(c[0]);
  };

  // Function head = first person in Management up the reporting line.
  const headOf = (r: Raw): string | null => {
    const seen = new Set<Raw>([r]);
    let x: Raw | null = r;
    while (x) {
      if (x !== r && key(x["Department"]) === "management") return mail(x);
      const up: Raw | null = find(x["Manager"], "manager");
      if (!up || seen.has(up)) return null;
      seen.add(up); x = up;
    }
    return null;
  };

  const boxes = new Map(tidy(boxRows).filter((b) => text(b["Box Name"])).map((b) => [key(b["Box Name"]), b]));
  const people: SheetPerson[] = [];
  const priv: SheetPrivate[] = [];
  list.forEach((r) => {
    const joining = isoDate(r["Date of Joining"]);
    if (!joining) { note("No joining date. Not imported", tag(r)); return; }
    const mgr = find(r["Manager"], "manager");
    const self = mgr === r;
    if (mgr && !self && gone(mgr) && !gone(r)) note("Reports to someone who has left", `${tag(r)} → ${nm(mgr)}`);
    const lwd = isoDate(r["LWD"]);
    if (gone(r) && !lwd) note("Has left, but has no usable last working day. Not counted in exits", tag(r));
    if (!gone(r) && lwd && new Date(lwd) < today) note("Last working day has passed but not marked Relieved. Still counted as current", `${tag(r)}, ${lwd}`);
    if (!text(r["Job Status"])) note("Job Status is blank. Counted as current", tag(r));
    if (!gone(r) && !text(r["Box HRBP"])) note("No Box HRBP. No HRBP can see them, only their managers and admins", tag(r));
    const email = mail(r);
    if (!gone(r) && !email) note("Current employee without an email", tag(r));
    if (!gone(r) && email && !email.endsWith("@fieldassist.com")) note("Email is not @fieldassist.com", `${tag(r)}, ${email}`);
    const names = (text(r["Box Name"]) ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    // Box names can contain commas themselves, so try the full text first.
    const full = text(r["Box Name"]);
    const boxName = full && boxes.has(key(full)) ? full : names.length ? names.find((n) => boxes.has(key(n))) ?? longestBox(full!, boxes) ?? names[0] : null;
    if (full && boxName !== full) note("In more than one box. Counted in the first", `${tag(r)}: ${boxName}`);
    const box = boxName ? boxes.get(key(boxName)) : undefined;
    const rating = typeof r["H1 2026"] === "number" ? r["H1 2026"] : Number(text(r["H1 2026"]) ?? NaN);
    const rated = rating >= 1 && rating <= 5;
    if (!Number.isNaN(rating) && !rated) note("H1 2026 rating is outside 1 to 5. Left blank", `${tag(r)}: ${rating}`);
    const level = levelNo(r["Level"]) >= 0 ? text(r["Level"])!.toUpperCase() : null;
    const crit = key(r["Critical Employee"]);
    if (crit && !["high", "medium", "low", "yes", "no"].includes(crit)) note("Unclear value in Critical Employee. Treated as not critical", `${tag(r)}: ${text(r["Critical Employee"])}`);
    people.push({
      emp_id: id(r), name: nm(r), email, job_title: text(r["Job Title"]), level, department: text(r["Department"]) ?? "Not set",
      sub_vertical: text(r["Sub Department"]), joining_date: joining, location: text(r["Location"]),
      manager_email: mgr && !self ? mail(mgr)! : UNASSIGNED,
      rollup_manager_email: (() => { const x = find(r["Roll up Manager"], "roll-up manager"); return x && x !== r ? mail(x) : null; })(),
      function_head_email: headOf(r),
      active: !gone(r), exit_date: gone(r) ? lwd : null, job_status: text(r["Job Status"]), last_working_day: lwd, resignation_type: text(r["Resignation Type"]),
      box_name: boxName, box_owner_email: box ? (() => { const x = find(box["Box Owner"], "box owner"); return x ? mail(x) : null; })() : null,
      // Who may open this person as their HRBP. Only "Box HRBP" counts; the "HRBP" column is not used.
      box_hrbp_email: hrbp(r["Box HRBP"]),
      h1_2026_rating: rated ? rating : null,
      is_critical_role: ["high", "medium", "yes"].includes(crit) || ["yes", "high", "medium"].includes(key(r["Critical Position"])),
    });
    const rag = key(r["RAG Status (HRBP)"]), fr = key(r["Flight Risk"]), nj = Number(text(r["NJ Rating"]) ?? NaN);
    priv.push({
      emp_id: id(r), hrbp_rag: rag === "green" || rag === "amber" || rag === "red" ? rag : null, flight_risk: fr === "yes" || fr === "no" ? fr : null,
      remarks: text(r["Remarks"]), action_taken: text(r["Action Taken"]), action_status: text(r["Status"]), last_connect: text(r["Last Connect"]), nj_rating: Number.isNaN(nj) ? null : nj,
      leaving_first_thought: text(r["When did you first think about leaving?"]), leaving_trigger: text(r["What triggered this?"]), leaving_could_have_changed: text(r["What could have changed your decision?"]),
    });
  });

  // Mobile numbers for sign-in. A number shared by two people would open the wrong record, so neither gets it.
  const mobileCol = MOBILE.map((m) => Object.keys(rows[0]).find((c) => key(c) === m)).find(Boolean);
  const logins: SheetLogin[] = [];
  if (!mobileCol) note("Mobile numbers", "The sheet has no Mobile Number column, so sign-in numbers were not changed");
  else {
    const imported = new Set(people.map((p) => p.emp_id));
    const owners = new Map<string, Raw[]>();
    list.filter((r) => !gone(r) && imported.has(id(r))).forEach((r) => {
      const phone = indianMobile(r[mobileCol]);
      if (!phone) { note("No usable 10-digit mobile number. They can't sign in unless one was saved earlier", tag(r)); return; }
      if (!mail(r)) { note("Has a mobile number but no email. They can't sign in, because access follows the email on record", tag(r)); return; }
      owners.set(phone, [...(owners.get(phone) ?? []), r]);
    });
    owners.forEach((l, phone) => {
      if (l.length > 1) note("Two people share a mobile number. Neither was saved", l.map(tag).join(", "));
      else logins.push({ emp_id: id(l[0]), phone });
    });
  }
  return { people, priv, logins, notes: [...log.entries()].map(([title, items]) => ({ title, items })) };
}

/** The known box whose name opens the text, for names that contain commas. */
function longestBox(full: string, boxes: Map<string, Raw>): string | null {
  const k = key(full);
  const hit = [...boxes.keys()].filter((b) => k.startsWith(b)).sort((a, b) => b.length - a.length)[0];
  return hit ? text(boxes.get(hit)!["Box Name"]) : null;
}
