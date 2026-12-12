import type { Metadata } from "next";
import Scorecard from "@/components/Scorecard";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { PILLARS } from "@/lib/scorecard";
import { jsonLdScript, pageMetadata, reactPageJsonLd } from "@/lib/site-pages";

// React because the scorecard is interactive. The heading, introduction and
// the five pillars are server-rendered, so the page reads fully without JS.

const PATH = "/scorecard/";
const TITLE = "GOP SCALE Scorecard: Free 10-Minute Self-Assessment";
const DESCRIPTION =
  "A free 10-minute self-assessment for promoter-led businesses: 25 statements across five pillars, an overall score and your top three gaps to act on.";
const UPDATED = "2026-12-12";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const jsonLd = reactPageJsonLd({
  path: PATH,
  title: TITLE,
  description: DESCRIPTION,
  updated: UPDATED,
  crumbs: [
    { name: "Home", path: "/" },
    { name: "SCALE Scorecard", path: PATH },
  ],
});

export default function ScorecardPage() {
  return (
    <>
      <SiteHeader current={PATH} />
      <main id="main">
        <section className="hero big">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <a href="/">Home</a> &rsaquo; <span>SCALE Scorecard</span>
            </nav>
            <h1>Is your business built to scale beyond you?</h1>
            <p className="lead">
              The GOP SCALE Scorecard is a 10-minute self-assessment for promoter-led businesses. 25
              statements, five pillars, one clear picture of where to act first.
            </p>
            <p className="hero-note">
              This is a self-assessment, not a peer benchmark. It is a starting point for a
              conversation, not a verdict.
            </p>
            <p>
              <a className="btn" href="#scorecard">
                Start the scorecard
              </a>
            </p>
          </div>
        </section>

        <div className="wrap prose sectioned">
          <div className="sec-lead">
            <p className="answer">
              <strong>What is the GOP SCALE Scorecard?</strong> A free 10-minute self-assessment with
              25 statements across five pillars (Strategic Asset Audit, Crisis Phase Mapping,
              Alignment Diagnostics, Leverageable Capabilities, Execution Scorecard). It gives a
              score, a band and your top three gaps. It is self-assessed and not a peer benchmark.
            </p>
          </div>
          <section className="sec">
            <h2>The five pillars</h2>
            <div className="sec-text">
              <p>
                Each statement is answered on a scale of 1 to 5, where 1 is not at all true, 3 is
                partly true and 5 is fully and consistently true. You can go back and change an
                answer at any point.
              </p>
            </div>
            <div className="sec-wide">
              <ol className="sc-pillars">
                {PILLARS.map((p) => (
                  <li key={p.key}>
                    <span className="k">{p.key}</span>
                    <b>{p.name}</b>
                    <span>{p.question}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="sec sec-solo" id="scorecard" aria-label="The scorecard">
            <Scorecard />
          </section>
        </div>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
    </>
  );
}
