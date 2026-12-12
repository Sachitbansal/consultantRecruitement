import type { Metadata } from "next";
import JoinForm from "@/components/JoinForm";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { jsonLdScript, pageMetadata, reactPageJsonLd } from "@/lib/site-pages";

// React because it hosts the application form.

const PATH = "/join-us/";
const TITLE = "Join GOP: Practice Partners and Embedded Operators";
const DESCRIPTION =
  "Join GOP as a practice partner, an embedded operator or a delivery partner, and work on real mandates with promoter-led manufacturers. Apply online.";
const UPDATED = "2026-12-12";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const jsonLd = reactPageJsonLd({
  path: PATH,
  title: TITLE,
  description: DESCRIPTION,
  updated: UPDATED,
  crumbs: [
    { name: "Home", path: "/" },
    { name: "Join us", path: PATH },
  ],
});

const tracks = [
  {
    title: "Practice partners",
    body: "Senior operators with 20+ years in manufacturing, commercial, finance, procurement, governance or digital. Part-time or full-time. You lead a practice area and share in the engagements you bring or deliver.",
  },
  {
    title: "Embedded operators",
    body: "Executives placed inside client businesses to drive execution day to day.",
    href: "/join-us/embedded-operator/",
    link: "See the Embedded Operator – Chief of Staff role",
  },
  {
    title: "Delivery and supply partners",
    body: "Firms that deliver under a mutual MOU for specific capabilities.",
  },
];

const steps = [
  "Introductory call",
  "Reference and work sample",
  "Partner engagement letter or MOU",
  "First assignment",
];

export default function JoinPage() {
  return (
    <>
      <SiteHeader current={PATH} />
      <main id="main">
        <section className="hero big">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <a href="/">Home</a> &rsaquo; <span>Join us</span>
            </nav>
            <h1>Join operators who run businesses, not decks.</h1>
            <p className="lead">
              GOP is built by senior operators for promoter-led businesses. We are looking for people
              and firms who can deliver, not just advise.
            </p>
            <p>
              <a className="btn" href="#apply">
                Apply to join
              </a>
            </p>
          </div>
        </section>

        <div className="wrap prose sectioned">
          <div className="sec-lead">
            <p className="answer">
              <strong>How can I join GOP?</strong> Through this page: as a practice partner, an
              embedded operator or a delivery partner. Tell us your track, your record and your
              availability. If there is a fit, we start with an introductory call, then a reference
              and a work sample, before a partner engagement letter or MOU and a first assignment.
            </p>
          </div>

          <section className="sec">
            <h2>Three tracks</h2>
            <div className="sec-wide">
              <div className="grid">
                {tracks.map((t, i) => (
                  <div className="card" key={t.title}>
                    <p className="kicker">Track {i + 1}</p>
                    <h3>{t.title}</h3>
                    <p>{t.body}</p>
                    {t.href && (
                      <p>
                        <a className="more" href={t.href}>
                          {t.link}
                        </a>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="sec">
            <h2>What you get</h2>
            <div className="sec-text">
              <ul>
                <li>Real mandates with promoter-led manufacturers.</li>
                <li>A shared framework (the S.C.A.L.E. Matrix) and tools.</li>
                <li>A brand and pipeline you do not have to build alone.</li>
              </ul>
            </div>
          </section>

          <section className="sec">
            <h2>What we expect</h2>
            <div className="sec-text">
              <p>A verifiable record, a reference we can call, and a work sample.</p>
            </div>
          </section>

          <section className="sec">
            <h2>How it works</h2>
            <div className="sec-wide">
              <div className="grid steps">
                {steps.map((s, i) => (
                  <div className="card" key={s}>
                    <span className="num">{i + 1}</span>
                    <h3>{s}</h3>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="sec sec-form" id="apply">
            <div className="form-aside">
              <h2>Apply to join</h2>
              <p>
                Prefer email? Write to <a href="mailto:gop@sbssdigital.com">gop@sbssdigital.com</a>.
              </p>
              <p className="note">
                We use your details only to assess your application and contact you about it. See the{" "}
                <a href="/privacy-policy/">privacy policy</a>.
              </p>
            </div>
            <div className="form-panel">
              <JoinForm />
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
    </>
  );
}
