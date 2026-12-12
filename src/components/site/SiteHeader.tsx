import { cta } from "@/lib/gop-content";
import { audienceLinks, mainAfterServices, services } from "./nav";
import SiteMenu from "./SiteMenu";

/**
 * Plain <a> links, not next/link: every marketing page is static HTML.
 * "What We Do" is a <details> dropdown. The top nav shows on wide screens;
 * the full-screen menu (SiteMenu) lists every page on all screens.
 */
export default function SiteHeader({ current }: { current: string }) {
  const isCurrent = (href: string) =>
    current === href || (href !== "/" && current.startsWith(href));
  const inServices = current === "/what-we-do/" || current.startsWith("/services/");
  const link = (l: { href: string; label: string }) => (
    <a key={l.href} href={l.href} aria-current={isCurrent(l.href) ? "page" : undefined}>
      {l.label}
    </a>
  );
  return (
    <header className="site-header">
      <div className="wrap hdr">
        <a className="brand" href="/" aria-label="GOP Growth Operating Partners - home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/img/gop-monogram.webp"
            alt="GOP Growth Operating Partners logo"
            width={120}
            height={45}
          />
        </a>
        <nav className="nav" aria-label="Main">
          {audienceLinks.map(link)}
          <details className="dd">
            <summary data-current={inServices ? "" : undefined}>What We Do</summary>
            <div className="ddmenu">
              {link({ href: "/what-we-do/", label: "All capabilities" })}
              {services.map(link)}
            </div>
          </details>
          {mainAfterServices.map(link)}
          <a
            className="navcta"
            href={cta.href}
            aria-current={isCurrent(cta.href) ? "page" : undefined}
          >
            {cta.label}
          </a>
        </nav>
        <SiteMenu current={current} />
      </div>
    </header>
  );
}
