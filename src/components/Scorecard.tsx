"use client";

import { useRef, useState } from "react";
import LeadForm, { type Field } from "@/components/LeadForm";
import {
  LEAD_REVENUE_BANDS,
  PILLARS,
  SCALE_LABELS,
  STATEMENT_COUNT,
  scoreAnswers,
  type ScorecardResult,
} from "@/lib/scorecard";

const GATE_FIELDS: Field[] = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "company", label: "Company", type: "text", autoComplete: "organization" },
  { name: "role", label: "Role", type: "text", autoComplete: "organization-title" },
  { name: "revenue", label: "Revenue band", type: "select", options: LEAD_REVENUE_BANDS },
  { name: "industry", label: "Industry", type: "text" },
  { name: "email", label: "Work email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
];

/** Pillars one screen at a time, then the details gate, then the result. */
export default function Scorecard() {
  const [answers, setAnswers] = useState<(number | null)[]>(Array(STATEMENT_COUNT).fill(null));
  const [step, setStep] = useState(0); // 0–4 pillars, 5 gate, 6 result
  const [result, setResult] = useState<ScorecardResult | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const answered = answers.filter((a) => a !== null).length;
  const go = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ block: "start" });
      top.current?.focus({ preventScroll: true });
    });
  };

  const set = (i: number, v: number) =>
    setAnswers((prev) => prev.map((a, j) => (j === i ? v : a)));

  if (step === 6 && result) return <Result result={result} topRef={top} />;

  const pillar = PILLARS[step];
  const offset = step * 5;
  const screenDone = step < 5 && answers.slice(offset, offset + 5).every((a) => a !== null);

  return (
    <div className="sc" ref={top} tabIndex={-1}>
      <div className="sc-progress" aria-hidden="true">
        <span style={{ width: `${(answered / STATEMENT_COUNT) * 100}%` }} />
      </div>
      <p className="sc-count">
        {step < 5 ? `Part ${step + 1} of 5 · ` : ""}
        {answered} of {STATEMENT_COUNT} answered
      </p>

      {step < 5 ? (
        <>
          <p className="kicker">
            {pillar.key} &middot; {pillar.question}
          </p>
          <h2 className="sc-pillar">{pillar.name}</h2>
          <p className="sc-scale">
            1 = Not at all true &middot; 3 = Partly true &middot; 5 = Fully and consistently true
          </p>
          <ol className="sc-list" start={offset + 1}>
            {pillar.statements.map((s, k) => {
              const i = offset + k;
              return (
                <li key={i}>
                  <fieldset>
                    <legend>{s}</legend>
                    <div className="sc-opts">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <label key={v} className={answers[i] === v ? "on" : undefined}>
                          <input
                            type="radio"
                            name={`q${i}`}
                            value={v}
                            checked={answers[i] === v}
                            onChange={() => set(i, v)}
                          />
                          <span className="n">{v}</span>
                          {SCALE_LABELS[v] && <span className="t">{SCALE_LABELS[v]}</span>}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
          <div className="sc-nav">
            {step > 0 && (
              <button type="button" className="btn ghost-dark" onClick={() => go(step - 1)}>
                Back
              </button>
            )}
            <button type="button" className="btn dark" disabled={!screenDone} onClick={() => go(step + 1)}>
              {step < 4 ? "Next" : "See my result"}
            </button>
            {!screenDone && <span className="sc-hint">Answer all five statements to continue.</span>}
          </div>
        </>
      ) : (
        <>
          <h2 className="sc-pillar">Where should we send your result?</h2>
          <p>Your score, band, five pillar scores and top three gaps appear on the next screen, and a copy is emailed to you.</p>
          <LeadForm
            kind="scorecard"
            fields={GATE_FIELDS}
            submitLabel="Show my result"
            extra={{ answers }}
            onDone={(payload) => {
              const r = (payload.result as ScorecardResult | undefined) ?? scoreAnswers(answers as number[]);
              setResult(r);
              go(6);
            }}
          />
          <div className="sc-nav">
            <button type="button" className="btn ghost-dark" onClick={() => go(4)}>
              Back
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Result({ result, topRef }: { result: ScorecardResult; topRef: React.RefObject<HTMLDivElement> }) {
  return (
    <div className="sc sc-result" ref={topRef} tabIndex={-1}>
      <p className="kicker">Your GOP SCALE Scorecard</p>
      <div className="sc-score">
        <strong>{result.score}</strong>
        <span>/ 100</span>
      </div>
      <h2 className="sc-band">{result.band.name}</h2>
      <p className="sc-bandline">{result.band.line}</p>

      <h3>Your five pillars</h3>
      <ul className="sc-bars">
        {result.pillars.map((p) => (
          <li key={p.key}>
            <span className="l">{p.name}</span>
            <span className="bar" aria-hidden="true">
              <span style={{ width: `${((p.total - 5) / 20) * 100}%` }} />
            </span>
            <span className="v">{p.total}/25</span>
          </li>
        ))}
      </ul>

      <h3>Your top three gaps</h3>
      <ol className="sc-gaps">
        {result.gaps.map((g) => (
          <li key={g.key}>
            <strong>{g.name}.</strong> {g.line}
          </li>
        ))}
      </ol>

      <p>
        <a className="btn dark" href="/contact/?i=promoter&src=scorecard">
          Discuss your result with GOP
        </a>
      </p>
      <p className="sc-foot">Self-assessed. Not a benchmark against peers. A copy has been emailed to you.</p>
    </div>
  );
}
