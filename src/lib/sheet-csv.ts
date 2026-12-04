// FOUNDRY SHEET KIT 1/3: src/lib/sheet-csv.ts  (copy as-is — no imports: safe in server AND 'use client' files)
export type Cell = string | number | boolean | Date | null | undefined;
export const APP_TZ = 'Asia/Seoul'; // the app's time zone for dates in files (change only for an app run elsewhere)
export const EXPORT_MAX_ROWS = 10000; // one download — more runs a 512MB app out of memory (Excel) — measured

/** «2026-10-24», «2026.10.24», «2026/10/24», optionally « 08:30» → that moment in APP_TZ. Anything else (or 2026-02-30) → null. */
export function parseLocalWhen(text: string): Date | null {
  const m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})\.?(?:[ T](\d{1,2}):(\d{2}))?$/.exec(text.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0'].map(Number);
  const want = Date.UTC(y, mo - 1, d, h, mi);
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: APP_TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const shift = (t: number) => { const p = Object.fromEntries(fmt.formatToParts(t).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
  let t = want - shift(want);
  t = want - shift(t); // twice: the offset can change between the guess and the answer (summer time, Korea 1987-88)
  const out = new Date(t);
  const day = `${m[1]}-${pad2(mo)}-${pad2(d)}`;
  // a date alone only has to land on that day (some days have no 00:00 — summer time started at midnight, Korea 1955)
  const same = m[4] ? localWhen(out) === `${day} ${pad2(h)}:${pad2(mi)}` : localWhen(out).slice(0, 10) === day;
  return same ? out : null;
}
const pad2 = (n: number) => String(n).padStart(2, '0');

/** «1,000원» → 1000 · «» → null · «abc» / «12 34» / «1,2,3» / «0x10» → NaN (a row error). Never turns an empty cell into 0. */
export function toNumber(text: string): number | null {
  const t = text.trim().replace(/^[₩$]|원$/g, '').trim();
  if (t === '') return null;
  if (!/^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(t)) return NaN;
  const n = Number(t.replace(/,/g, ''));
  return Number.isSafeInteger(Math.trunc(n)) ? n : NaN;
}

/** A Date as the app's local wall-clock text: «2026-10-24» at midnight, else «2026-10-24 08:30». */
export function localWhen(d: Date): string {
  const s = d.toLocaleString('sv-SE', { timeZone: APP_TZ, hour12: false }).slice(0, 16); // «2026-10-24 08:30»
  return s.endsWith(' 00:00') ? s.slice(0, 10) : s;
}

/** CSV that Excel opens with 한글 intact (BOM). Text starting with = + - @ gets a leading ' so Excel never runs it as a formula. */
export function toCsv(headers: string[], rows: Cell[][]): string {
  const esc = (v: Cell) => {
    let s = v == null ? '' : v instanceof Date ? localWhen(v) : String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
}
