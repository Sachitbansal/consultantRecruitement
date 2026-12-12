/**
 * The GOP SCALE Scorecard: 25 statements, five pillars, scored 0–100.
 * Shared by the /scorecard/ page (client) and /api/lead (server), so the
 * score a visitor sees is the score GOP receives. Wording is from the change
 * brief of 5 December 2026; do not edit it without the owner's sign-off.
 */

export type PillarKey = "S" | "C" | "A" | "L" | "E";

export interface Pillar {
  key: PillarKey;
  name: string;
  question: string;
  statements: string[];
  /** Shown when the pillar is among the three lowest. */
  gap: string;
}

export const PILLARS: Pillar[] = [
  {
    key: "S",
    name: "Strategic Asset Audit",
    question: "What are we scaling?",
    statements: [
      "We can name specific strengths (process, product, network, brand) that competitors cannot easily copy.",
      "Those strengths are documented and not held only in a few people's heads.",
      "We know true margin by product and by customer, not just overall.",
      "Our top customers or dealers stay with us for reasons beyond price.",
      "We deliberately protect and invest in our key assets (know-how, dealer network, formulations, certifications).",
    ],
    gap: "Your defensible strengths are not yet clearly identified or protected.",
  },
  {
    key: "C",
    name: "Crisis Phase Mapping",
    question: "When do we act, and on what?",
    statements: [
      "Decisions, even small ones, do not wait for the promoter.",
      "Roles and reporting lines are clear and people follow them.",
      "Growth over the last three years has not caused repeated firefighting, delays or quality slips.",
      "Second-line leaders take ownership of results.",
      "We can predict where the next bottleneck will appear as we grow.",
    ],
    gap: "Your current size is creating predictable strain on leadership and control.",
  },
  {
    key: "A",
    name: "Alignment Diagnostics",
    question: "What is actually broken?",
    statements: [
      "Our strategy is written down and the leadership team explains it the same way.",
      "Our systems (ERP, reports) give reliable numbers without manual patching.",
      "Our organisation structure matches how work actually gets done.",
      "Our leadership team has the skills needed for the next stage of growth.",
      "Our values and management style are understood and practised by staff.",
    ],
    gap: "Strategy, structure, systems and people are not pulling in the same direction.",
  },
  {
    key: "L",
    name: "Leverageable Capabilities",
    question: "How do we scale?",
    statements: [
      "We systematically track market, competitor and customer shifts.",
      "When we spot an opportunity, there is a defined way to evaluate and fund it.",
      "In the last three years we launched a new product, market or channel through a repeatable process.",
      "Key processes run without the promoter's day-to-day involvement.",
      "We learn from failures and turn fixes into standard practice.",
    ],
    gap: "Growth still depends on the promoter rather than a repeatable engine.",
  },
  {
    key: "E",
    name: "Execution Scorecard",
    question: "So what?",
    statements: [
      "We review 5–7 KPIs every week with named owners.",
      "Targets cascade from the promoter down to teams.",
      "We track customer metrics (repeat orders, on-time delivery, complaints), not only sales.",
      "We measure process efficiency (for example OEE, yield, working-capital days).",
      "We track people and capability (training, attrition) and act on it.",
    ],
    gap: "You lack a weekly measurement rhythm that proves progress.",
  },
];

export const SCALE_LABELS: Record<number, string> = {
  1: "Not at all true",
  2: "",
  3: "Partly true",
  4: "",
  5: "Fully and consistently true",
};

export const STATEMENT_COUNT = 25;

export interface Band {
  min: number;
  name: string;
  line: string;
}

export const BANDS: Band[] = [
  { min: 80, name: "Investor-ready", line: "Strong base. Next is proof, governance and capital strategy." },
  { min: 60, name: "Scaling-ready", line: "Foundations exist. Gaps are specific and addressable." },
  { min: 40, name: "Stretching", line: "Growth is outrunning structure. Strain is predictable and fixable." },
  { min: 0, name: "Founder-dependent", line: "The business runs on you. Priority is to build systems and second-line ownership." },
];

export interface ScorecardResult {
  score: number;
  band: Band;
  pillars: { key: PillarKey; name: string; total: number }[];
  gaps: { key: PillarKey; name: string; line: string }[];
}

export function validAnswers(answers: unknown): answers is number[] {
  return (
    Array.isArray(answers) &&
    answers.length === STATEMENT_COUNT &&
    answers.every((a) => Number.isInteger(a) && a >= 1 && a <= 5)
  );
}

/**
 * Score = (raw − 25) / 100 × 100, rounded; raw is the sum of all 25 answers.
 * Pillar totals run 5–25. Top gaps are the three lowest pillars, ties broken
 * in S, C, A, L, E order.
 */
export function scoreAnswers(answers: number[]): ScorecardResult {
  const raw = answers.reduce((sum, a) => sum + a, 0);
  const score = Math.round(((raw - 25) / 100) * 100);
  const band = BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1];
  const pillars = PILLARS.map((p, i) => ({
    key: p.key,
    name: p.name,
    total: answers.slice(i * 5, i * 5 + 5).reduce((s, a) => s + a, 0),
  }));
  const gaps = pillars
    .map((p, order) => ({ ...p, order }))
    .sort((a, b) => a.total - b.total || a.order - b.order)
    .slice(0, 3)
    .map((p) => ({ key: p.key, name: p.name, line: PILLARS[p.order].gap }));
  return { score, band, pillars, gaps };
}

/** Revenue bands for the scorecard and checklist forms. */
export const LEAD_REVENUE_BANDS = [
  "Below ₹50 cr",
  "₹50–150 cr",
  "₹150–500 cr",
  "Above ₹500 cr",
];

export const JOIN_TRACKS = [
  "Practice partner",
  "Embedded operator",
  "Delivery and supply partner",
];

export const JOIN_AVAILABILITY = ["Immediate", "1–3 months", "Part-time alongside a job"];

/** Consent wording, one per form. Stored with each lead. */
export const CONSENT_TEXT = {
  scorecard: "I agree to be contacted about this assessment and GOP's services.",
  checklist: "I agree to be contacted about this checklist and GOP's services.",
  join: "I agree to GOP using these details to assess my application and contact me about it.",
} as const;
