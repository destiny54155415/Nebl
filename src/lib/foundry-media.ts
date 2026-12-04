// FOUNDRY MEDIA KIT 1/3: src/lib/foundry-media.ts  (copy as-is — server only)
import crypto from 'node:crypto';
/** Short-lived permission for the owner's browser to send one photo to Foundry. Server only — never send the secret. */
export function mediaTicket(purpose: 'upload' | 'generate'): string | null {
  const secret = process.env.FOUNDRY_MEDIA_SECRET;
  const pid = process.env.FOUNDRY_PROJECT_ID;
  if (!secret || !pid) return null;
  const exp = Date.now() + 10 * 60_000;
  const sig = crypto.createHmac('sha256', secret).update(`${pid}.${exp}.${purpose}`).digest('hex');
  return `${pid}.${exp}.${purpose}.${sig}`;
}
export function mediaApi(): string {
  return (process.env.FOUNDRY_MEDIA_API || 'https://api.serion.dev').replace(/\/+$/, '');
}
/** Member photo permission (MEMBER KIT) — one logged-in member, upload only. memberId never leaves the server (keyed hash). */
export function memberTicket(memberId: string): string | null {
  const secret = process.env.FOUNDRY_MEDIA_SECRET;
  const pid = process.env.FOUNDRY_PROJECT_ID;
  if (!secret || !pid || !memberId) return null;
  const key = crypto.createHmac('sha256', secret).update(`member:${memberId}`).digest('hex').slice(0, 16);
  const exp = Date.now() + 10 * 60_000;
  const sig = crypto.createHmac('sha256', secret).update(`${pid}.${exp}.member.${key}`).digest('hex');
  return `${pid}.${exp}.member.${key}.${sig}`;
}
/** Visitor PDF permission (DOC KIT) — anyone on this app's form may send a PDF; Foundry limits per visitor and per app. */
export function docTicket(): string | null {
  const secret = process.env.FOUNDRY_MEDIA_SECRET;
  const pid = process.env.FOUNDRY_PROJECT_ID;
  if (!secret || !pid) return null;
  const exp = Date.now() + 10 * 60_000;
  const sig = crypto.createHmac('sha256', secret).update(`${pid}.${exp}.doc`).digest('hex');
  return `${pid}.${exp}.doc.${sig}`;
}
/** Open ONE stored PDF (DOC KIT) — admin only; the ticket is bound to that file name. */
export function docViewTicket(name: string): string | null {
  const secret = process.env.FOUNDRY_MEDIA_SECRET;
  const pid = process.env.FOUNDRY_PROJECT_ID;
  if (!secret || !pid || !/^d-[0-9a-f]{16}\.pdf$/.test(name)) return null;
  const exp = Date.now() + 2 * 60_000; // short: the link travels in the address (Foundry refuses more than 6 minutes)
  const sig = crypto.createHmac('sha256', secret).update(`${pid}.${exp}.docview.${name}`).digest('hex');
  return `${pid}.${exp}.docview.${name}.${sig}`;
}
/** Same-site POST only — a ticket route must not answer another site's page. */
export function sameSiteRequest(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
