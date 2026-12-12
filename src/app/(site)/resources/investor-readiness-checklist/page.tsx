import type { Metadata } from "next";
import ChecklistForm from "@/components/ChecklistForm";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { jsonLdScript, pageMetadata, reactPageJsonLd } from "@/lib/site-pages";

// React because it hosts the gated download form.

const PATH = "/resources/investor-readiness-checklist/";
const TITLE = "Investor-Readiness Diligence Checklist | GOP";
const DESCRIPTION =
  "A free 60-question checklist of what investors diligence in a ₹150–500 cr manufacturer, with the evidence to keep ready before you raise capital or sell.";
const UPDATED = "2026-12-12";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const jsonLd = reactPageJsonLd({
  path: PATH,
  title: TITLE,
  description: DESCRIPTION,
  updated: UPDATED,
  crumbs: [
    { name: "Home", path: "/" },
    { name: "Investor-Readiness Checklist", path: PATH },
  ],
});

export default function ChecklistPage() {
  return (
    <>
      <SiteHeader current={PATH} />
      <main id="main">
        <section className="hero big">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <a href="/">Home</a> &rsaquo; <span>Investor-Readiness Checklist</span>
            </nav>
            <h1>What will an investor ask about your business? Find out before they do.</h1>
            <p className="lead">
              A practical checklist of the questions investors diligence in a mid-size manufacturer,
              so you can fix gaps before you raise capital or sell.
            </p>
            <p>
              <a className="btn" href="#get">
                Get the checklist
              </a>
            </p>
          </div>
        </section>

        <div className="wrap prose sectioned">
          <div className="sec-lead">
            <p className="answer">
              <strong>What is the investor-readiness checklist?</strong> The Investor-Readiness
              Diligence Checklist for ₹150–500 cr Manufacturers is a 60-question checklist, in 10
              sections, of what investors commonly diligence in a mid-size manufacturer, with the
              evidence to keep ready. It is free to download, and you can work through it with your finance and operations heads in about two hours.
            </p>
          </div>

          <section className="sec">
            <h2>What&rsquo;s inside</h2>
            <div className="sec-text">
              <ul>
                <li>
                  The areas investors examine: financials, customers, operations, governance, people
                  and legal
                </li>
                <li>60 questions across 10 sections, each with the evidence investors will ask to see</li>
                <li>
                  A self-check you can complete with your finance and operations heads in about two
                  hours
                </li>
                <li>Where to start if you have six months, and where if you have two years</li>
              </ul>
              <p>
                <a href="/insights/what-investors-diligence-in-a-mid-size-manufacturer/">
                  Read the thinking behind it
                </a>
                .
              </p>
            </div>
          </section>

          <section className="sec sec-form" id="get">
            <div className="form-aside">
              <h2>Get the checklist</h2>
              <p>Tell us who you are and the download link appears straight away.</p>
              <p className="note">
                We use your details to send the checklist and to contact you about it. See the{" "}
                <a href="/privacy-policy/">privacy policy</a>.
              </p>
            </div>
            <div className="form-panel">
              <ChecklistForm />
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
    </>
  );
}
