"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { CONSENT_TEXT } from "@/lib/scorecard";

/**
 * The lead form behind /scorecard/, the investor-readiness checklist and
 * /join-us/. Posts to /api/lead. Field sets differ per form; validation is
 * repeated on the server, which has the final word.
 */

export type LeadKind = "scorecard" | "checklist" | "join";

export type Field =
  | { name: string; label: string; type: "text" | "email" | "tel" | "url"; autoComplete?: string; half?: boolean }
  | { name: string; label: string; type: "select"; options: string[]; half?: boolean };

type Props = {
  kind: LeadKind;
  fields: Field[];
  submitLabel: string;
  /** Extra values sent with the form, e.g. the scorecard answers. */
  extra?: Record<string, unknown>;
  onDone: (payload: Record<string, unknown>) => void;
  note?: string;
};

type Resp = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } & Record<string, unknown>;

const EMAIL_RE = /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
const PHONE_RE = /^[+()\d][\d\s()+-]{6,19}$/;

function check(fields: Field[], v: Record<string, string>): Record<string, string> {
  const e: Record<string, string> = {};
  for (const f of fields) {
    const val = (v[f.name] ?? "").trim();
    if (!val) e[f.name] = f.type === "select" ? "Please choose one" : `Please enter your ${f.label.toLowerCase()}`;
    else if (f.type === "email" && !EMAIL_RE.test(val)) e[f.name] = "Please use a full email address, e.g. name@company.com";
    else if (f.type === "tel" && !PHONE_RE.test(val)) e[f.name] = "That phone number does not look right";
  }
  if (v.consent !== "yes") e.consent = "Please tick the box to continue";
  return e;
}

export default function LeadForm({ kind, fields, submitLabel, extra, onDone, note }: Props) {
  const uid = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [source, setSource] = useState({ src: "", utm: "", referrer: "" });

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    // ?track=embedded-operator and the like preselect a matching option.
    for (const fld of fields) {
      const want = (p.get(fld.name) ?? "").toLowerCase().replace(/-/g, " ");
      if (fld.type !== "select" || !want) continue;
      const hit = fld.options.find((o) => o.toLowerCase() === want);
      const el = document.getElementById(`${uid}-${fld.name}`) as HTMLSelectElement | null;
      if (hit && el) el.value = hit;
    }
    const utm = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]
      .filter((k) => p.get(k))
      .map((k) => `${k}=${p.get(k)}`)
      .join("&");
    setSource({
      src: (p.get("src") ?? "").slice(0, 60),
      utm: utm.slice(0, 300),
      referrer: document.referrer.slice(0, 300),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const found = check(fields, values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) {
      form.querySelector<HTMLElement>('[data-invalid="true"] input, [data-invalid="true"] select')?.focus();
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...values, ...source, ...extra, kind }),
      });
      let payload: Resp | null = null;
      try {
        payload = (await res.json()) as Resp;
      } catch {
        payload = null;
      }
      if (!res.ok || !payload?.ok) {
        if (payload?.fieldErrors) setErrors(payload.fieldErrors);
        setFormError(payload?.error ?? "Could not submit right now. Please try again shortly.");
        return;
      }
      onDone(payload);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  const err = (name: string) =>
    errors[name] ? (
      <span className="field-error" id={`${uid}-${name}-err`}>
        {errors[name]}
      </span>
    ) : null;

  const ctl = (name: string) => ({
    id: `${uid}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${uid}-${name}-err` : undefined,
  });

  return (
    <form className="enq lead" onSubmit={onSubmit} noValidate>
      {formError && (
        <p className="form-alert" role="alert">
          {formError} You can also email <a href="mailto:gop@sbssdigital.com">gop@sbssdigital.com</a>.
        </p>
      )}
      <div className="lead-grid">
        {fields.map((f) => (
          <div key={f.name} className={`field${f.half === false ? " full" : ""}`} data-invalid={errors[f.name] ? "true" : undefined}>
            <label htmlFor={`${uid}-${f.name}`}>{f.label}</label>
            {f.type === "select" ? (
              <select {...ctl(f.name)} defaultValue="" required>
                <option value="">Select one</option>
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input {...ctl(f.name)} type={f.type} autoComplete={f.autoComplete} required />
            )}
            {err(f.name)}
          </div>
        ))}
      </div>
      <div className="field" data-invalid={errors.consent ? "true" : undefined}>
        <label className="check" htmlFor={`${uid}-consent`}>
          <input {...ctl("consent")} type="checkbox" value="yes" required />
          <span>
            {CONSENT_TEXT[kind]} See the <a href="/privacy-policy/">privacy policy</a>.
          </span>
        </label>
        {err("consent")}
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${uid}-website`}>Website</label>
        <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" disabled={sending}>
        {sending ? "Sending…" : submitLabel}
      </button>
      {note && <p className="form-note">{note}</p>}
    </form>
  );
}
