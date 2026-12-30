/**
 * The one place that decides who is a HiPo, who is a Supernova and where someone sits in the 9-box.
 *
 * HiPo      = current performance rating of 4 or above. Potential plays no part.
 * 9-box     = performance and potential together.
 * Supernova = performance 4.7 or above and potential 5.
 */
import type { Employee, Quadrant } from "@/lib/types";

export const HIPO_MIN = 4;

export type NineRules = { custom: boolean; perfHi: number; perfMid: number; potHi: number; potMid: number; nova: number; novaPot: number };
export const NINE_DEFAULTS: NineRules = { custom: false, perfHi: 3.5, perfMid: 2.5, potHi: 3.5, potMid: 2.5, nova: 4.7, novaPot: 5 };

const known = (v: number | null | undefined): v is number => v != null && !Number.isNaN(v);

/** The exact rating is compared; it is never rounded. No rating means not a HiPo. */
export const isHipoRating = (rating: number | null | undefined, min: number = HIPO_MIN): boolean => known(rating) && rating >= min;

/** Performance letter + potential letter (H, M, L). Undefined means "not placed": a rating is missing. */
export function placeNineBox(x: { byHand?: string; stored?: string; perf?: number; pot?: number }, r: NineRules): string | undefined {
  if (x.byHand) return x.byHand;
  if (!known(x.perf) || !known(x.pot)) return undefined;
  const band = (v: number, hi: number, mid: number) => (v >= hi ? "H" : v >= mid ? "M" : "L");
  const pot = band(x.pot, r.potHi, r.potMid);
  if (pot === "H") return x.perf >= r.nova && x.pot >= r.novaPot ? "HH" : x.perf >= r.perfMid ? "MH" : "LH";
  // The Medium and Low potential rows keep the position saved in the database.
  return !r.custom && x.stored && x.stored[1] !== "H" ? x.stored : band(x.perf, r.perfHi, r.perfMid) + pot;
}

/** Values stored in the database never change; only the names people read do. */
export const QUADRANT_TO_SEG: Record<string, string> = {
  Star: "HH", "High Performer": "HM", Risk: "HL", "Key Player": "MH", "Core Player": "MM", "Solid Performer": "ML", "Question Mark": "LH", Inconsistent: "LM", Iceberg: "LL",
};
export const SEG_TO_QUADRANT = Object.fromEntries(Object.entries(QUADRANT_TO_SEG).map(([q, s]) => [s, q])) as Record<string, Quadrant>;
export const quadrantLabel = (stored: string | null | undefined): string => (!stored ? "Not placed" : stored === "Star" ? "Supernova" : stored === "Key Player" ? "Star" : stored);

type Rated = Pick<Employee, "h2_rating" | "annual_rating" | "potential_rating" | "nine_box_quadrant" | "nine_box_override"> & Partial<Pick<Employee, "h1_2026_rating" | "sheet_synced_at" | "unrated_fields">>;

/** Ratings as recorded; a field the import had to fill in counts as missing. */
export function ratingsOf(e: Rated) {
  const get = (f: "h2_rating" | "annual_rating" | "potential_rating" | "h1_2026_rating") => {
    const v = e[f];
    return v == null || (v as unknown) === "" || Number.isNaN(Number(v)) || e.unrated_fields?.includes(f) ? undefined : Number(v);
  };
  const h2 = get("h2_rating"), annual = get("annual_rating"), h1 = get("h1_2026_rating");
  // Once the employee sheet is in, H1 2026 is the latest cycle and H2 is the one before it.
  const latest = e.sheet_synced_at ? h1 : annual;
  return { h2, annual, h1, latest, pot: get("potential_rating"), current: latest ?? h2 };
}
/** The latest completed rating on record. */
export const currentRating = (e: Rated) => ratingsOf(e).current;

/* The Admin page edits these limits in this browser; the older pages read the same values. */
const KEY = "fieldsense.rules";
export type Rules = { hipo: number; nine: NineRules };
export function saveRules(r: Rules) {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* the older pages then use the defaults */ }
}
export function readRules(): Rules {
  let o: Partial<Rules> = {};
  try { o = JSON.parse((typeof localStorage === "undefined" ? null : localStorage.getItem(KEY)) || "{}"); } catch { /* use the defaults */ }
  return { hipo: o.hipo ?? HIPO_MIN, nine: { ...NINE_DEFAULTS, ...o.nine } };
}

export const isHipo = (e: Rated, r: Rules = readRules()) => isHipoRating(currentRating(e), r.hipo);
/** Where the older pages put someone, as the stored value. Null means not placed. */
export function quadrantOf(e: Rated, r: Rules = readRules()): Quadrant | null {
  const x = ratingsOf(e);
  const k = placeNineBox({ byHand: e.nine_box_override ? QUADRANT_TO_SEG[e.nine_box_override] : undefined, stored: x.h1 === undefined ? QUADRANT_TO_SEG[e.nine_box_quadrant] : undefined, perf: x.latest, pot: x.pot }, r.nine);
  return k ? SEG_TO_QUADRANT[k] : null;
}
export const nineBoxLabel = (e: Rated, r?: Rules) => quadrantLabel(quadrantOf(e, r));
