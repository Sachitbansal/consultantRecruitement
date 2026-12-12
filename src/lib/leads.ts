import { createHmac, timingSafeEqual } from "node:crypto";
import { promises as dns } from "node:dns";
import nodemailer from "nodemailer";
import type { NextRequest } from "next/server";

/**
 * Shared plumbing for the lead forms (/scorecard/, the investor-readiness
 * checklist, /join-us/). Same rules as /api/contact: origin guard, rate limit,
 * honeypot, email-domain check, header-safe values, mail through the site's
 * SMTP account. There is no database for leads: like contact enquiries, each
 * submission is delivered by email to CONTACT_TO_EMAIL, and that email is the
 * record, consent version and timestamp included.
 */

export const SMTP_PASS = process.env.SMTP_PASS ?? "";
const SMTP_HOST = process.env.SMTP_HOST ?? "mail.sbssdigital.com";
const SMTP_PORT = Number(process.env.SMTP_PORT ?? 465);
const SMTP_USER = process.env.SMTP_USER ?? "noreply@sbssdigital.com";
export const FROM = {
  name: process.env.CONTACT_FROM_NAME ?? "Growth Operating Partners",
  address: process.env.CONTACT_FROM_EMAIL ?? "noreply@sbssdigital.com",
};
export const TO = {
  name: process.env.CONTACT_TO_NAME ?? "GOP",
  address: process.env.CONTACT_TO_EMAIL ?? "gop@sbssdigital.com",
};
const VERIFY_EMAIL_DOMAIN = (process.env.CONTACT_VERIFY_EMAIL_DOMAIN ?? "true") !== "false";
const ALLOWED_ORIGINS = (process.env.CONTACT_ALLOWED_ORIGINS ?? "https://gop.sbssdigital.com")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

/**
 * Bump when the consent wording on the forms changes, so every stored lead
 * says which wording the person agreed to.
 */
export const CONSENT_VERSION = "2026-12-v1";

export function originAllowed(req: NextRequest): boolean {
  const origin = (req.headers.get("origin") ?? "").replace(/\/+$/, "");
  return !origin || !ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes(origin);
}

/** Strip control characters, then trim. */
export function clean(value: unknown, max = 500): string {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim().slice(0, max);
}

/** Strip CR/LF so user input can never inject extra mail headers. */
export function headerSafe(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export const EMAIL_RE = /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
export const PHONE_RE = /^[+()\d][\d\s()+-]{6,19}$/;

/** True unless DNS says the domain definitely does not exist. */
export async function emailDomainDeliverable(email: string): Promise<boolean> {
  if (!VERIFY_EMAIL_DOMAIN) return true;
  const domain = email.slice(email.lastIndexOf("@") + 1);
  if (!domain) return false;
  const results = await Promise.allSettled([
    dns.resolveMx(domain),
    dns.resolve4(domain),
    dns.resolve6(domain),
  ]);
  if (results.some((r) => r.status === "fulfilled")) return true;
  return !results.every(
    (r) =>
      r.status === "rejected" &&
      ["ENOTFOUND", "ENODATA"].includes((r.reason as NodeJS.ErrnoException)?.code ?? ""),
  );
}

export function smtpTransport() {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
  });
}

/** Label/value rows as a plain-text block and an HTML table. */
export function renderRows(rows: Record<string, string>) {
  const text = Object.entries(rows)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  const html =
    `<table style="border-collapse:collapse">` +
    Object.entries(rows)
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 16px 4px 0;color:#5b6472;vertical-align:top">${escapeHtml(k)}</td>` +
          `<td style="padding:4px 0"><strong>${escapeHtml(v)}</strong></td></tr>`,
      )
      .join("") +
    `</table>`;
  return { text, html };
}

export const mailShell = (inner: string) =>
  `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;` +
  `color:#1a2233;line-height:1.6;max-width:640px">${inner}</div>`;

// ------------------------------------------------------- checklist download

/**
 * Short-lived signed links for the checklist PDF, so the file is reachable
 * only from the form's thank-you state and is never listable. The key is
 * CHECKLIST_SECRET, or derived from SESSION_SECRET when that is not set.
 */
function checklistKey(): string {
  const own = process.env.CHECKLIST_SECRET;
  if (own) return own;
  const session = process.env.SESSION_SECRET ?? "";
  return session ? `checklist:${session}` : "";
}

export const CHECKLIST_TTL_SEC = 60 * 60 * 24; // 24 hours

export function signChecklistToken(now = Date.now()): string | null {
  const key = checklistKey();
  if (!key) return null;
  const exp = Math.floor(now / 1000) + CHECKLIST_TTL_SEC;
  const sig = createHmac("sha256", key).update(String(exp)).digest("base64url");
  return `${exp}.${sig}`;
}

export function verifyChecklistToken(token: string, now = Date.now()): boolean {
  const key = checklistKey();
  const [expStr, sig] = token.split(".");
  if (!key || !expStr || !sig || !/^\d+$/.test(expStr)) return false;
  if (Number(expStr) < Math.floor(now / 1000)) return false;
  const want = createHmac("sha256", key).update(expStr).digest();
  const got = Buffer.from(sig, "base64url");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Base of the download link: CHECKLIST_URL, else this site's own endpoint. */
export const CHECKLIST_URL = process.env.CHECKLIST_URL ?? "/api/checklist";
