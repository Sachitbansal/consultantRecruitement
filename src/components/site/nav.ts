/** One source of truth for the marketing site's navigation. */

export const services = [
  { href: "/services/profitable-growth/", label: "Profitable Growth and Market Expansion" },
  { href: "/services/commercial-excellence/", label: "Commercial Excellence and Brand Growth" },
  { href: "/services/operational-excellence/", label: "Operational Excellence and Margin Improvement" },
  { href: "/services/investment-readiness/", label: "Governance and Investment Readiness" },
  { href: "/services/growth-capital-value-creation/", label: "Growth Capital and Post-Investment Value Creation" },
  { href: "/services/digital-growth-ai/", label: "Digital Growth and AI Enablement" },
];

export const audienceLinks = [
  { href: "/business-promoters/", label: "For Business Promoters" },
  { href: "/mid-market-investors/", label: "For Mid-Market Investors" },
];

export const mainAfterServices = [
  { href: "/our-approach/", label: "Our Approach" },
  { href: "/about/", label: "About GOP" },
  { href: "/insights/", label: "Insights" },
];

export const legalLinks = [
  { href: "/privacy-policy/", label: "Privacy Policy" },
  { href: "/disclaimer/", label: "Disclaimer" },
];

/** Every basic page, in the order the full-screen menu lists them. */
export const menuLinks: { href: string; label: string; sub?: { href: string; label: string }[] }[] = [
  { href: "/", label: "Home" },
  { href: "/business-promoters/", label: "For Business Promoters" },
  { href: "/mid-market-investors/", label: "For Mid-Market Investors" },
  { href: "/what-we-do/", label: "What We Do" },
  { href: "/our-approach/", label: "Our Approach" },
  { href: "/experience-outcomes/", label: "Experience and Outcomes" },
  { href: "/gop-vs-consultants/", label: "GOP vs Consultants" },
  { href: "/insights/", label: "Insights", sub: [{ href: "/glossary/", label: "Glossary" }] },
  { href: "/scorecard/", label: "SCALE Scorecard" },
  { href: "/resources/investor-readiness-checklist/", label: "Investor-Readiness Checklist" },
  { href: "/about/", label: "About GOP" },
  { href: "/our-people/", label: "Our People" },
  { href: "/partners/", label: "Partner with Us" },
  { href: "/join-us/", label: "Join Us" },
  { href: "/faqs/", label: "FAQs" },
  { href: "/contact/", label: "Contact Us" },
];
