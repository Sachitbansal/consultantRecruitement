import { NextRequest, NextResponse } from "next/server";
import {
  CHECKLIST_URL,
  CONSENT_VERSION,
  EMAIL_RE,
  FROM,
  PHONE_RE,
  SMTP_PASS,
  TO,
  clean,
  emailDomainDeliverable,
  escapeHtml,
  headerSafe,
  mailShell,
  originAllowed,
  renderRows,
  signChecklistToken,
  smtpTransport,
} from "@/lib/leads";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  CONSENT_TEXT,
  JOIN_AVAILABILITY,
  JOIN_TRACKS,
  LEAD_REVENUE_BANDS,
  PILLARS,
  scoreAnswers,
  validAnswers,
} from "@/lib/scorecard";

export const runtime = "nodejs";

/**
 * One endpoint for the three lead forms: kind = scorecard | checklist | join.
 * Every submission is emailed to CONTACT_TO_EMAIL with all fields, the
 * consent wording and version, a timestamp and the traffic source. The
 * scorecard also emails the visitor their result; the checklist returns a
 * short-lived download link.
 */

type Kind = "scorecard" | "checklist" | "join";
const KINDS: Kind[] = ["scorecard", "checklist", "join"];

const RATE_LIMIT = Number(process.env.CONTACT_RATE_LIMIT ?? 5);
const RATE_WINDOW_MS = Number(process.env.CONTACT_RATE_WINDOW_SEC ?? 900) * 1000;

const SUBJECT: Record<Kind, string> = {
  scorecard: "GOP scorecard",
  checklist: "GOP checklist download",
  join: "GOP join application",
};

function bad(fieldErrors: Record<string, string>) {
  return NextResponse.json(
    { ok: false, error: "Please check the highlighted fields.", fieldErrors },
    { status: 400 },
  );
}

export async function POST(req: NextRequest) {
  if (!originAllowed(req)) {
    return NextResponse.json({ ok: false, error: "Request blocked." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`lead:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many submissions from this connection. Try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const kind = clean(body.kind) as Kind;
  if (!KINDS.includes(kind)) {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const f = {
    name: clean(body.name, 120),
    company: clean(body.company, 160),
    role: clean(body.role, 160),
    revenue: clean(body.revenue, 40),
    industry: clean(body.industry, 120),
    email: clean(body.email, 200),
    phone: clean(body.phone, 30),
    track: clean(body.track, 60),
    linkedin: clean(body.linkedin, 300),
    expertise: clean(body.expertise, 300),
    availability: clean(body.availability, 60),
    consent: clean(body.consent, 10),
    website: clean(body.website, 200), // honeypot
    src: clean(body.src, 60),
    utm: clean(body.utm, 300),
    referrer: clean(body.referrer, 300),
  };

  const e: Record<string, string> = {};
  if (f.name.length < 2 || !/\p{L}/u.test(f.name)) e.name = "Please enter your name";
  if (!EMAIL_RE.test(f.email)) e.email = "Please use a full email address, e.g. name@company.com";
  if (!PHONE_RE.test(f.phone)) e.phone = "Please enter a phone number we can reach you on";
  if (f.consent !== "yes") e.consent = "Please tick the box to continue";

  if (kind === "scorecard" || kind === "checklist") {
    if (f.company.length < 2) e.company = "Please enter your company";
    if (f.role.length < 2) e.role = "Please enter your role";
    if (!LEAD_REVENUE_BANDS.includes(f.revenue)) e.revenue = "Please choose a revenue band";
  }
  if (kind === "scorecard" && f.industry.length < 2) e.industry = "Please enter your industry";
  if (kind === "join") {
    if (!JOIN_TRACKS.includes(f.track)) e.track = "Please choose a track";
    if (f.role.length < 2) e.role = "Please enter your current role and organisation";
    if (!/^https?:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(f.linkedin))
      e.linkedin = "Please paste your LinkedIn profile URL";
    if (f.expertise.length < 2) e.expertise = "Please tell us your area of expertise";
    if (!JOIN_AVAILABILITY.includes(f.availability)) e.availability = "Please choose your availability";
  }

  let result: ReturnType<typeof scoreAnswers> | null = null;
  let answers: number[] = [];
  if (kind === "scorecard") {
    if (!validAnswers(body.answers)) {
      return NextResponse.json(
        { ok: false, error: "Please answer all 25 statements." },
        { status: 400 },
      );
    }
    answers = body.answers;
    result = scoreAnswers(answers);
  }

  if (!e.email && !(await emailDomainDeliverable(f.email))) {
    e.email = "That email domain does not seem to exist. Please check the spelling.";
  }
  if (Object.keys(e).length) return bad(e);

  // Honeypot tripped: look successful, send nothing.
  if (f.website !== "") {
    return NextResponse.json({ ok: true, result });
  }

  if (!SMTP_PASS) {
    console.error("[lead] SMTP_PASS is not set");
    return NextResponse.json({ ok: false, error: "This form is not configured yet." }, { status: 500 });
  }

  const name = headerSafe(f.name);
  const email = headerSafe(f.email);
  const received = new Date().toISOString();

  const rows: Record<string, string> = { Form: SUBJECT[kind], Name: name };
  if (kind === "join") {
    Object.assign(rows, {
      Track: f.track,
      "Current role / organisation": headerSafe(f.role),
      LinkedIn: headerSafe(f.linkedin),
      "Area of expertise": headerSafe(f.expertise),
      Availability: f.availability,
    });
  } else {
    Object.assign(rows, {
      Company: headerSafe(f.company),
      Role: headerSafe(f.role),
      "Revenue band": f.revenue,
    });
    if (kind === "scorecard") rows.Industry = headerSafe(f.industry);
  }
  Object.assign(rows, { Email: email, Phone: headerSafe(f.phone) });
  if (result) {
    rows.Score = `${result.score} / 100`;
    rows.Band = result.band.name;
    for (const p of result.pillars) rows[`${p.key}: ${p.name}`] = `${p.total} / 25`;
    rows["Top gaps"] = result.gaps.map((g) => g.name).join(", ");
    rows.Answers = PILLARS.map(
      (p, i) => `${p.key} ${answers.slice(i * 5, i * 5 + 5).join(" ")}`,
    ).join(" | ");
  }
  Object.assign(rows, {
    Consent: `Yes: "${CONSENT_TEXT[kind]}"`,
    "Consent version": CONSENT_VERSION,
    "Consent time": received,
    Source: f.src || "—",
    UTM: f.utm || "—",
    Referrer: f.referrer || "—",
    IP: ip,
  });

  const { text, html } = renderRows(rows);
  const label = kind === "join" ? f.track : headerSafe(f.company);
  const transport = smtpTransport();

  try {
    await transport.sendMail({
      from: FROM,
      to: TO,
      replyTo: { name, address: email },
      subject: `[${SUBJECT[kind]}] ${label} — ${name}`,
      text,
      html: mailShell(`<h2 style="margin:0 0 16px;font-size:17px;color:#0b1f40">${escapeHtml(SUBJECT[kind])}</h2>${html}`),
    });
  } catch (err) {
    console.error("[lead] send failed:", err instanceof Error ? err.message : "unknown error");
    return NextResponse.json(
      { ok: false, error: "Could not submit right now. Please try again shortly." },
      { status: 502 },
    );
  }

  // The visitor's copy of their scorecard. Only computed values and their
  // escaped name appear: nothing free-typed is echoed to the address given.
  if (result) {
    try {
      const bars = result.pillars
        .map(
          (p) =>
            `<tr><td style="padding:6px 12px 6px 0">${escapeHtml(p.name)}</td>` +
            `<td style="padding:6px 0;width:220px"><div style="background:#e6e9ef;height:10px;border-radius:5px">` +
            `<div style="background:#011A41;height:10px;border-radius:5px;width:${Math.round(((p.total - 5) / 20) * 100)}%"></div></div></td>` +
            `<td style="padding:6px 0 6px 12px;color:#5b6472">${p.total}/25</td></tr>`,
        )
        .join("");
      const gaps = result.gaps
        .map((g) => `<li><strong>${escapeHtml(g.name)}:</strong> ${escapeHtml(g.line)}</li>`)
        .join("");
      await transport.sendMail({
        from: FROM,
        to: { name, address: email },
        replyTo: TO,
        headers: { "Auto-Submitted": "auto-generated", "X-Auto-Response-Suppress": "All" },
        subject: `Your GOP SCALE Scorecard result: ${result.score}/100`,
        text:
          `Hello ${name},\n\nYour GOP SCALE Scorecard score is ${result.score}/100: ${result.band.name}.\n` +
          `${result.band.line}\n\n` +
          result.pillars.map((p) => `${p.name}: ${p.total}/25`).join("\n") +
          `\n\nTop gaps:\n` +
          result.gaps.map((g) => `- ${g.name}: ${g.line}`).join("\n") +
          `\n\nDiscuss your result with GOP: https://gop.sbssdigital.com/contact/?i=promoter&src=scorecard\n\n` +
          `Self-assessed. Not a benchmark against peers.`,
        html: mailShell(
          `<p>Hello ${escapeHtml(name)},</p>` +
            `<p style="font-size:28px;margin:8px 0;color:#011A41"><strong>${result.score}/100</strong> &middot; ${escapeHtml(result.band.name)}</p>` +
            `<p>${escapeHtml(result.band.line)}</p>` +
            `<table style="border-collapse:collapse;margin:16px 0">${bars}</table>` +
            `<p><strong>Your top three gaps</strong></p><ul>${gaps}</ul>` +
            `<p><a href="https://gop.sbssdigital.com/contact/?i=promoter&amp;src=scorecard" ` +
            `style="display:inline-block;background:#011A41;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">` +
            `Discuss your result with GOP</a></p>` +
            `<p style="margin-top:24px;color:#5b6472;font-size:13px">Self-assessed. Not a benchmark against peers.</p>`,
        ),
      });
    } catch (err) {
      console.error("[lead] result email failed:", err instanceof Error ? err.message : "unknown error");
    }
  }

  if (kind === "checklist") {
    const token = signChecklistToken();
    const download = token ? `${CHECKLIST_URL}?t=${encodeURIComponent(token)}` : null;
    return NextResponse.json({ ok: true, download });
  }
  return NextResponse.json({ ok: true, result });
}
