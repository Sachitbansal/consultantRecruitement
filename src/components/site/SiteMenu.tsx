"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cta, site } from "@/lib/gop-content";
import { legalLinks, menuLinks, services } from "./nav";

/**
 * Full-screen menu with every basic page, one tap away. The burger opens it on
 * phones (where the top nav is hidden) and on desktop (beside the top nav).
 * Esc or the close button shuts it, a tapped link shuts it, focus stays
 * inside while it is open and returns to the burger afterwards. The links are
 * server-rendered, so they are in the HTML whether or not the menu is open.
 */
export default function SiteMenu({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.classList.add("menu-open");
    const first = panel.current?.querySelector<HTMLElement>("a, button, summary");
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(
        panel.current.querySelectorAll<HTMLElement>("a, button, summary"),
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.classList.remove("menu-open");
    };
  }, [open, close]);

  const isCurrent = (href: string) =>
    current === href || (href !== "/" && current.startsWith(href));
  const aria = (href: string) => (isCurrent(href) ? ("page" as const) : undefined);
  // Any tap on a link closes the menu, including same-page anchors.
  const onPanelClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="menubtn"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="burger" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="menubtn-label">Menu</span>
      </button>

      <div
        id="site-menu"
        ref={panel}
        className="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        hidden={!open}
        onClick={onPanelClick}
      >
        <div className="wrap menu-in">
          <div className="menu-top">
            <a className="btn dark menu-cta" href={cta.href}>
              {cta.label}
            </a>
            <button type="button" className="menu-close" onClick={close} aria-label="Close menu">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <nav aria-label="All pages">
            <ol className="menu-list">
              {menuLinks.map((l) => (
                <li key={l.href}>
                  {l.href === "/what-we-do/" ? (
                    <details>
                      <summary>{l.label}</summary>
                      <ul>
                        {services.map((s) => (
                          <li key={s.href}>
                            <a href={s.href} aria-current={aria(s.href)}>
                              {s.label}
                            </a>
                          </li>
                        ))}
                        <li>
                          <a href="/what-we-do/" aria-current={current === "/what-we-do/" ? "page" : undefined}>
                            All capabilities
                          </a>
                        </li>
                      </ul>
                    </details>
                  ) : (
                    <>
                      <a href={l.href} aria-current={l.href === "/" ? (current === "/" ? "page" : undefined) : aria(l.href)}>
                        {l.label}
                      </a>
                      {l.sub && (
                        <ul>
                          {l.sub.map((s) => (
                            <li key={s.href}>
                              <a href={s.href} aria-current={aria(s.href)}>
                                {s.label}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <div className="menu-foot">
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.linkedin} rel="noopener me" target="_blank">
              LinkedIn
            </a>
            {legalLinks.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
