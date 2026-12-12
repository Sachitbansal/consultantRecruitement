import type { MetadataRoute } from "next";
import { abs, getAllPages } from "@/lib/site-pages";

export const dynamic = "force-static";

// Marketing pages only. /contact/thanks/, legal drafts and the 404 are noindex, and the
// internal app is disallowed in robots.ts, so none of them belong here.
// Pages rendered by React (they host forms), so not in src/content/site.
// Add each new one here.
export const REACT_PAGES = [
  { path: "/contact/", modified: "2026-12-12", priority: 0.7 },
  { path: "/scorecard/", modified: "2026-12-12", priority: 0.8 },
  { path: "/resources/investor-readiness-checklist/", modified: "2026-12-12", priority: 0.8 },
  { path: "/join-us/", modified: "2026-12-12", priority: 0.6 },
].map((p) => ({
  url: abs(p.path),
  lastModified: p.modified,
  changeFrequency: "monthly" as const,
  priority: p.priority,
}));

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = getAllPages()
    .filter((page) => !page.meta.noindex)
    .map((page) => ({
    url: abs(page.path),
    lastModified: page.modified,
    changeFrequency: "monthly" as const,
    priority: page.kind === "home" ? 1 : page.kind === "article" ? 0.6 : 0.8,
  }));
  return [...pages, ...REACT_PAGES];
}
