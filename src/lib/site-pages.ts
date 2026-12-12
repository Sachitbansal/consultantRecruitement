import fs from "node:fs";
import path from "node:path";
import { site } from "@/lib/gop-content";

/**
 * The marketing site's pages live as HTML fragments in src/content/site/:
 *
 *   src/content/site/<route>/page.html   what goes inside <main>
 *   src/content/site/<route>/meta.json   title, description, OG image and the
 *                                        page-specific JSON-LD nodes
 *
 * `index/` is the home page. Adding a directory adds a page: the catch-all
 * route, the sitemaps and scripts/verify-site.mjs all discover pages from this
 * tree, so there is no second list to keep in sync.
 *
 * Everything JSON-LD can derive from the visible page is derived here rather
 * than stored, so schema and copy cannot drift apart: breadcrumbs come from
 * the crumbs <nav>, FAQPage from the "Frequently asked questions" section,
 * and published/updated dates from the byline <time> elements.
 */

const CONTENT_DIR = path.join(process.cwd(), "src/content/site");

export type PageKind = "home" | "lever" | "article" | "hub";

type JsonLdNode = Record<string, unknown>;

export interface PageMeta {
  title: string;
  description: string;
  ogImage: string;
  nodes: JsonLdNode[];
  /** Insights only: the heading it is listed under on /insights/. */
  category?: string;
  /** Kept out of search, the sitemaps and llms.txt (e.g. legal drafts under review). */
  noindex?: boolean;
}

export interface SitePage {
  /** Route segments, [] for home. */
  slug: string[];
  /** Canonical path with trailing slash, "/" for home. */
  path: string;
  kind: PageKind;
  html: string;
  meta: PageMeta;
  published?: string;
  modified?: string;
}

function kindOf(route: string): PageKind {
  if (route === "") return "home";
  if (route.startsWith("services/")) return "lever";
  if (route.startsWith("insights/")) return "article";
  return "hub";
}

function walk(dir: string, rel = ""): string[] {
  const routes: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    const childDir = path.join(dir, entry.name);
    if (fs.existsSync(path.join(childDir, "page.html"))) routes.push(childRel);
    routes.push(...walk(childDir, childRel));
  }
  return routes;
}

function times(html: string): string[] {
  const byline = html.match(/<p class="byline">[\s\S]*?<\/p>/)?.[0] ?? "";
  return Array.from(byline.matchAll(/<time datetime="([^"]+)">/g), (m) => m[1]);
}

let cache: SitePage[] | null = null;

export function getAllPages(): SitePage[] {
  if (cache) return cache;
  cache = walk(CONTENT_DIR)
    .map((dirRel) => {
      const route = dirRel === "index" ? "" : dirRel;
      const dir = path.join(CONTENT_DIR, dirRel);
      const html = fs.readFileSync(path.join(dir, "page.html"), "utf8");
      const meta = JSON.parse(
        fs.readFileSync(path.join(dir, "meta.json"), "utf8"),
      ) as PageMeta & { modified?: string };
      const [published, modified] = times(html);
      return {
        slug: route ? route.split("/") : [],
        path: route ? `/${route}/` : "/",
        kind: kindOf(route),
        html,
        meta,
        published,
        modified: modified ?? published ?? meta.modified,
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
  for (const page of cache) {
    if (page.html.includes(INSIGHTS_INDEX)) {
      page.html = page.html.replace(INSIGHTS_INDEX, insightsIndex(cache));
    }
  }
  return cache;
}

// ----------------------------------------------------------- insights index

/** Placeholder in insights/page.html, replaced with the article cards. */
const INSIGHTS_INDEX = "<!-- insights-index -->";

/** Display order on /insights/. A category not listed here goes last. */
const CATEGORY_ORDER = [
  "Profitable Growth",
  "Commercial Excellence",
  "Operational Improvement",
  "Investment Readiness",
  "Growth Capital",
  "Portfolio Value Creation",
  "Digital Growth and AI",
  "Governance and Leadership",
];

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function insightsIndex(pages: SitePage[]): string {
  const articles = pages.filter((p) => p.kind === "article");
  const categories = Array.from(new Set(articles.map((a) => a.meta.category ?? "More insights")));
  const rank = (c: string) => {
    const i = CATEGORY_ORDER.indexOf(c);
    return i < 0 ? CATEGORY_ORDER.length : i;
  };
  categories.sort((a, b) => rank(a) - rank(b));
  return categories
    .map((category) => {
      const cards = articles
        .filter((a) => (a.meta.category ?? "More insights") === category)
        .map((a) => {
          const author = a.html.match(/<p class="byline">By <strong>([\s\S]*?)<\/strong>/)?.[1] ?? "GOP Editorial";
          return (
            `<div class="card"><h3><a href="${a.path}">${h1Html(a.html)}</a></h3>` +
            `<p>${escapeHtml(a.meta.description)}</p><p class="byline">By ${author}` +
            (a.published ? ` &middot; <time datetime="${a.published}">${longDate(a.published)}</time>` : "") +
            `</p></div>`
          );
        })
        .join("\n");
      return `<h2>${escapeHtml(category)}</h2><div class="grid">\n${cards}\n</div>`;
    })
    .join("\n");
}

function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function h1Html(html: string): string {
  return html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? "";
}

export function getPage(slug: string[] = []): SitePage | undefined {
  const p = slug.length ? `/${slug.join("/")}/` : "/";
  return getAllPages().find((page) => page.path === p);
}

/** Absolute URL on the canonical host. */
export function abs(p: string): string {
  return new URL(p, site.url).toString();
}

// ------------------------------------------------------------------ JSON-LD

const ORG_ID = abs("/#organization");
const WEBSITE_ID = abs("/#website");

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&rsaquo;/g, "›")
    .replace(/&middot;/g, "·")
    .replace(/&rarr;/g, "→")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

export function h1Of(html: string): string {
  return decode(html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? "");
}

/** Q&A pairs from the visible FAQ section (h3 question, following p answer). */
/** Marks a page (/faqs/) whose every h3 + p pair is a question and answer. */
const FAQ_PAGE = "<!-- faq-page -->";

export function faqOf(html: string): { q: string; a: string }[] {
  if (html.includes(FAQ_PAGE)) {
    return Array.from(
      html.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g),
      (m) => ({ q: decode(m[1]), a: decode(m[2]) }),
    );
  }
  const start = html.search(/<h2>Frequently asked questions<\/h2>/);
  if (start < 0) return [];
  const rest = html.slice(start + 1);
  const end = rest.search(/<h2>|<\/div>\s*<section class="cta"/);
  const section = end < 0 ? rest : rest.slice(0, end);
  return Array.from(
    section.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g),
    (m) => ({ q: decode(m[1]), a: decode(m[2]) }),
  );
}

/**
 * The FAQ section as an accordion: each h3 question + p answer pair becomes a
 * <details> disclosure. Only the rendered HTML changes; faqOf() reads the
 * source fragment, and the answers stay in the DOM (closed, not removed), so
 * the FAQPage schema still matches visible content.
 */
export function faqAccordion(html: string): string {
  if (html.includes(FAQ_PAGE)) {
    return html.replace(
      /<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g,
      '<details class="faq"><summary><h3>$1</h3></summary><p>$2</p></details>',
    );
  }
  const start = html.search(/<h2>Frequently asked questions<\/h2>/);
  if (start < 0) return html;
  const rest = html.slice(start + 1);
  const endRel = rest.search(/<h2>|<\/div>\s*<section class="cta"/);
  const end = endRel < 0 ? html.length : start + 1 + endRel;
  const section = html
    .slice(start, end)
    .replace(
      /<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g,
      '<details class="faq"><summary><h3>$1</h3></summary><p>$2</p></details>',
    );
  return html.slice(0, start) + section + html.slice(end);
}

/**
 * "On this page" contents for long reading pages (articles and lever pages):
 * gives each h2 an id and puts a plain list of links beside the text. Server
 * rendered, so the jump links are in the HTML that crawlers and agents read.
 */
export function withToc(html: string, page: SitePage): string {
  if (page.kind !== "article" && page.kind !== "lever") return html;
  const open = '<div class="wrap prose">';
  const at = html.indexOf(open);
  if (at < 0) return html;
  const used = new Set<string>();
  const items: string[] = [];
  const tail = html.slice(at);
  const ctaIdx = tail.indexOf('<section class="cta"');
  const proseEnd = ctaIdx < 0 ? tail.length : ctaIdx;
  const body = tail.slice(0, proseEnd).replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    let id = decode(inner.replace(/<[^>]+>/g, ""))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    while (used.has(id)) id += "-2";
    used.add(id);
    items.push(`<li><a href="#${id}">${inner}</a></li>`);
    return `<h2 id="${id}">${inner}</h2>`;
  }) + tail.slice(proseEnd);
  if (items.length < 3) return html;
  const toc = `<nav class="toc" aria-label="On this page"><p>On this page</p><ol>${items.join("")}</ol></nav>`;
  // The prose block closes right before the CTA band (or at the end).
  const ctaAt = body.indexOf('<section class="cta"');
  const close = body.lastIndexOf("</div>", ctaAt < 0 ? body.length : ctaAt);
  if (close < 0) return html;
  const wrapped =
    body.slice(0, close).replace(open, `<div class="wrap prose has-toc">${toc}<div class="toc-body">`) +
    "</div>" +
    body.slice(close);
  return html.slice(0, at) + wrapped;
}

const VOID = new Set(["img", "br", "hr", "input", "source", "meta", "link", "wbr"]);

/** Split an HTML fragment into its top-level elements (text between them is dropped). */
function topLevel(fragment: string): string[] {
  const out: string[] = [];
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let depth = 0;
  let start = -1;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fragment))) {
    const tag = m[1].toLowerCase();
    const closing = m[0].startsWith("</");
    const selfClosing = VOID.has(tag) || m[0].endsWith("/>");
    if (!closing) {
      if (depth === 0) start = m.index;
      if (!selfClosing) depth++;
      else if (depth === 0) out.push(m[0]);
    } else {
      depth--;
      if (depth === 0 && start >= 0) {
        out.push(fragment.slice(start, re.lastIndex));
        start = -1;
      }
    }
  }
  return out;
}

const tagOf = (el: string) => el.match(/^<([a-zA-Z0-9]+)/)?.[1].toLowerCase() ?? "";
/** Elements that read as running text, and so sit in the right-hand column. */
const isText = (el: string) => {
  const t = tagOf(el);
  if (t === "p" || t === "h3" || t === "blockquote") return true;
  if (t === "ul" || t === "ol") return !/^<[uo]l class=/.test(el);
  if (t === "details") return el.startsWith('<details class="faq"');
  if (t === "dl") return el.startsWith('<dl class="glossary"');
  return false;
};

/**
 * Overview pages as sections: each h2 starts a <section>, its heading on the
 * left, the running text that follows it on the right, and wide pieces
 * (cards, tables, timelines) across the full width beneath. Everything stays
 * server-rendered HTML in the original order, so crawlers read the same page.
 */
export function withSections(html: string, page: SitePage): string {
  if (page.kind !== "home" && page.kind !== "hub") return html;
  const open = '<div class="wrap prose">';
  const at = html.indexOf(open);
  if (at < 0) return html;
  const ctaAt = html.indexOf('<section class="cta"', at);
  const close = html.lastIndexOf("</div>", ctaAt < 0 ? html.length : ctaAt);
  const inner = html.slice(at + open.length, close);
  const els = topLevel(inner);
  const firstH2 = els.findIndex((e) => tagOf(e) === "h2");
  if (firstH2 < 0) return html;

  const parts: string[] = [];
  const lead = els.slice(0, firstH2);
  if (lead.length) parts.push(`<div class="sec-lead">${lead.join("\n")}</div>`);
  let i = firstH2;
  while (i < els.length) {
    const h2 = els[i++];
    const text: string[] = [];
    while (i < els.length && isText(els[i])) text.push(els[i++]);
    const wide: string[] = [];
    while (i < els.length && tagOf(els[i]) !== "h2") wide.push(els[i++]);
    parts.push(
      `<section class="sec${text.length ? "" : " sec-solo"}">${h2}` +
        (text.length ? `<div class="sec-text">${text.join("\n")}</div>` : "") +
        (wide.length ? `<div class="sec-wide">${wide.join("\n")}</div>` : "") +
        `</section>`,
    );
  }
  return html.slice(0, at) + '<div class="wrap prose sectioned">' + parts.join("\n") + html.slice(close);
}

/** Breadcrumb trail from the visible crumbs nav. */
export function crumbsOf(html: string, page: SitePage): { name: string; url: string }[] {
  const nav = html.match(/<nav class="crumbs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  if (!nav) return [];
  const items = Array.from(nav.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g), (m) => ({
    name: decode(m[2]),
    url: abs(m[1]),
  }));
  const last = nav.match(/<span>([\s\S]*?)<\/span>\s*$/)?.[1];
  if (last) items.push({ name: decode(last), url: abs(page.path) });
  return items;
}

export function organizationNode(): JsonLdNode {
  return {
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORG_ID,
    name: site.name,
    alternateName: ["GOP", "Growth Operating Partners"],
    url: site.url,
    logo: abs("/assets/img/gop-growth-operating-partners-logo.webp"),
    image: abs(site.ogImage),
    slogan: site.tagline,
    description: `${site.entity}. ${site.about}`,
    email: site.email,
    address: { "@type": "PostalAddress", ...site.legal.address },
    foundingDate: site.foundingDate,
    areaServed: { "@type": "Country", name: "India" },
    knowsAbout: [
      "Profitable growth",
      "Market expansion",
      "Commercial excellence",
      "Brand growth",
      "Operational excellence",
      "Margin improvement",
      "Corporate governance",
      "Investment readiness",
      "Growth capital",
      "Post-investment value creation",
      "Portfolio value creation",
      "Digital growth and AI enablement",
    ],
    audience: {
      "@type": "BusinessAudience",
      audienceType: "Promoter-led businesses (primarily INR 150-500 crore revenue), and mid-market investors (PE and VC funds, family offices and UHNI portfolios)",
    },
    // GOP is a vertical (department) of the legal entity, SBSSdigital LLP.
    parentOrganization: {
      "@type": "Organization",
      "@id": `${site.parent.url}/#organization`,
      name: site.parent.name,
      legalName: site.legal.name,
      url: site.parent.url,
      foundingDate: site.legal.incorporatedIso,
      address: { "@type": "PostalAddress", ...site.legal.address },
      taxID: site.legal.gstin,
      identifier: [
        { "@type": "PropertyValue", propertyID: "LLPIN", value: site.legal.llpin },
        { "@type": "PropertyValue", propertyID: "GSTIN", value: site.legal.gstin },
        { "@type": "PropertyValue", propertyID: "Udyam", value: site.legal.udyam },
      ],
      department: { "@id": ORG_ID },
    },
    sameAs: [site.linkedin, site.quora, site.parent.url],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "enquiries",
      email: site.email,
      availableLanguage: ["English", "Hindi"],
      url: abs("/contact/"),
    },
  };
}

export function websiteNode(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: site.url,
    name: site.name,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-IN",
  };
}

export function breadcrumbNode(items: { name: string; url: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function faqNode(faq: { q: string; a: string }[]): JsonLdNode {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

const PAGE_TYPES = new Set(["WebPage", "AboutPage", "ContactPage", "CollectionPage"]);
const typeOf = (n: JsonLdNode) =>
  (Array.isArray(n["@type"]) ? n["@type"][0] : n["@type"]) as string;

export function jsonLdFor(page: SitePage): JsonLdNode {
  const graph: JsonLdNode[] = [];
  const isHomeOrAbout = page.kind === "home" || page.path === "/about/";

  if (isHomeOrAbout) graph.push(organizationNode());
  graph.push(websiteNode());

  const crumbs = crumbsOf(page.html, page);
  if (crumbs.length) graph.push(breadcrumbNode(crumbs));

  // Page-specific nodes from meta.json, with dates forced to the visible byline.
  for (const node of page.meta.nodes) {
    const n: JsonLdNode = { ...node };
    const t = typeOf(n);
    if (t === "Article") {
      n.headline = h1Of(page.html);
      n.description = page.meta.description;
      if (page.published) n.datePublished = page.published;
      if (page.modified) n.dateModified = page.modified;
    }
    if (PAGE_TYPES.has(t)) {
      n.isPartOf = { "@id": WEBSITE_ID };
      n.inLanguage = "en-IN";
      if (page.modified) n.dateModified = page.modified;
    }
    graph.push(n);
  }

  if (!page.meta.nodes.some((n) => PAGE_TYPES.has(typeOf(n)))) {
    graph.push({
      "@type": "WebPage",
      "@id": `${abs(page.path)}#page`,
      url: abs(page.path),
      name: page.meta.title,
      description: page.meta.description,
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": ORG_ID },
      inLanguage: "en-IN",
      ...(page.modified ? { dateModified: page.modified } : {}),
    });
  }

  const faq = faqOf(page.html);
  if (faq.length) graph.push(faqNode(faq));

  return { "@context": "https://schema.org", "@graph": graph };
}

/** JSON for a <script> body: `<` escaped so content can never close the tag. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// ----------------------------------------------------------------- metadata

export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): import("next").Metadata {
  const image = abs(opts.ogImage ?? site.ogImage);
  return {
    // absolute: every page title is written in full, within 62 characters.
    title: { absolute: opts.title },
    description: opts.description,
    alternates: { canonical: abs(opts.path) },
    robots: opts.noindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
    openGraph: {
      type: opts.type ?? "website",
      siteName: site.name,
      locale: "en_IN",
      url: abs(opts.path),
      title: opts.title,
      description: opts.description,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [image],
    },
  };
}

// ------------------------------------------------- React (form) page JSON-LD

/** JSON-LD for the React-rendered form pages: breadcrumb, WebPage, extras. */
export function reactPageJsonLd(opts: {
  path: string;
  title: string;
  description: string;
  crumbs: { name: string; path: string }[];
  updated: string;
  extra?: JsonLdNode[];
}): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode(),
      breadcrumbNode(opts.crumbs.map((c) => ({ name: c.name, url: abs(c.path) }))),
      {
        "@type": "WebPage",
        "@id": `${abs(opts.path)}#page`,
        url: abs(opts.path),
        name: opts.title,
        description: opts.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        inLanguage: "en-IN",
        dateModified: opts.updated,
      },
      ...(opts.extra ?? []),
    ],
  };
}
