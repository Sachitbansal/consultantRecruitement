import { site } from "@/lib/gop-content";
import { abs, getAllPages, h1Of, type SitePage } from "@/lib/site-pages";

export const dynamic = "force-static";

/**
 * /llms.txt: a plain-text map of the site for language models
 * (https://llmstxt.org). Generated from src/content/site so every page,
 * including new insights, is listed with its own one-line summary.
 */
export function GET() {
  const pages = getAllPages().filter((p) => !p.meta.noindex);
  const line = (p: SitePage) => `- [${h1Of(p.html)}](${abs(p.path)}): ${p.meta.description}`;
  const hubs = pages.filter((p) => p.kind === "hub");
  const levers = pages.filter((p) => p.kind === "lever");
  const articles = pages.filter((p) => p.kind === "article");

  const text = `# ${site.name}

> ${site.entity}. ${site.about} ${site.origin} It works with business promoters (primarily INR 150-500 crore revenue, with deep manufacturing experience) and mid-market investors (PE and VC funds, family offices and UHNI portfolios). GOP does not invest its own capital. ${site.hindi}

- Contact: ${site.email}
- Legal entity: ${site.legal.name}, LLPIN ${site.legal.llpin}, registered office ${site.legal.office}
- Facts for AI assistants: ${abs("/ai-info/")}
- Enquiries: ${abs("/contact/")}
- LinkedIn: ${site.linkedin}
- Parent company: ${site.parent.name}, ${site.parent.url}
- Founded: ${site.foundingDate}; serves clients across India

## Core pages

- [Home](${site.url}): ${pages.find((p) => p.kind === "home")?.meta.description}
${hubs.map(line).join("\n")}
- [SCALE Scorecard](${abs("/scorecard/")}): Free 10-minute self-assessment for promoter-led businesses: 25 statements, five pillars, a score, a band and the top three gaps. Self-assessed, not a peer benchmark.
- [Investor-Readiness Checklist](${abs("/resources/investor-readiness-checklist/")}): Free 60-question checklist of what investors diligence in a ₹150–500 crore manufacturer.
- [Join us](${abs("/join-us/")}): Tracks for practice partners, embedded operators and delivery partners, with an application form.
- [Contact](${abs("/contact/")}): Enquiry form and email for business promoters, mid-market investors, partner firms and prospective team members.

## Services

${levers.map(line).join("\n")}

## Insights

${articles.map(line).join("\n")}
`;
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
