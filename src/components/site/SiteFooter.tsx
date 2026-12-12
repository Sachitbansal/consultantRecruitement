import { site } from "@/lib/gop-content";
import { audienceLinks, legalLinks } from "./nav";

// Links grouped so the columns balance: who GOP works with, the firm itself,
// and reading plus contact. Legal links sit in the bottom bar.
const company = [
  { href: "/what-we-do/", label: "What We Do" },
  { href: "/our-approach/", label: "Our Approach" },
  { href: "/about/", label: "About GOP" },
  { href: "/our-people/", label: "Our People" },
  { href: "/experience-outcomes/", label: "Experience and Outcomes" },
  { href: "/partners/", label: "Partners" },
  { href: "/join-us/", label: "Join GOP" },
  { href: "/join-us/embedded-operator/", label: "Embedded Operator role" },
];
const resources = [
  { href: "/insights/", label: "Insights" },
  { href: "/glossary/", label: "Glossary" },
  { href: "/scorecard/", label: "SCALE Scorecard" },
  { href: "/resources/investor-readiness-checklist/", label: "Investor-Readiness Checklist" },
  { href: "/faqs/", label: "FAQs" },
  { href: "/ai-info/", label: "About GOP for AI assistants" },
];

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="fcols">
          <div className="fbrand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/gop-mark-light.png" alt="GOP Growth Operating Partners" width={120} height={46} loading="lazy" />
            <p>{site.tagline}</p>
            <p className="tag">{site.hindi}</p>
          </div>
          <Column title="Who we work with" links={audienceLinks} />
          <Column title="Company" links={company} />
          <div>
            <Column title="Resources" links={resources} />
            <h2 className="fsub">Contact</h2>
            <ul>
              <li>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <a href={site.linkedin} rel="noopener me" target="_blank">
                  GOP on LinkedIn
                </a>
              </li>
              <li>
                <a href={site.quora} rel="noopener me" target="_blank">
                  GOP on Quora
                </a>
              </li>
              <li>
                <a href="/contact/">Contact form</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="fbar">
          <p>
            &copy; {new Date().getFullYear()} Growth Operating Partners, a vertical of{" "}
            <a href={site.parent.url} rel="noopener">
              {site.parent.name}
            </a>
            .
          </p>
          <ul>
            {legalLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <p className="fine2 legal">
          Growth Operating Partners (GOP) is a vertical of {site.legal.name}. LLPIN{" "}
          {site.legal.llpin} &middot; Incorporated {site.legal.incorporated} &middot; Registered
          office: {site.legal.office} &middot; GSTIN {site.legal.gstin}
        </p>
        <p className="fine2">
          Outcomes shown on this site are prior-career work of GOP practice leads, not GOP client
          results, unless stated otherwise.
        </p>
      </div>
    </footer>
  );
}
