/** An Indian mobile number as the sign-in service stores it (91 + 10 digits), or null if it isn't one. */
export function indianMobile(v: unknown): string | null {
  const d = String(v ?? "").replace(/[\s()+.-]/g, "").replace(/^0+/, "");
  const m = /^(?:91)?([6-9]\d{9})$/.exec(d);
  return m ? `91${m[1]}` : null;
}
