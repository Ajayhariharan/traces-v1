import { type CSSProperties, useEffect, useRef, useState } from "react";
import { phase3VisualConfig, visualConfig } from "@/config/visual";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { PageRoute } from "@/types/navigation";

/**
 * Realm-specific colour identities for the Bifrost travel pulse.
 * Matches Phase 3 specification without altering any route or page logic.
 */
const ROUTE_ACCENTS: Partial<Record<PageRoute, string>> = {
  home: "#39FFD1",
  events: "#3377FF",
  clubs: "#00E5FF",
  schedule: "#FFD580",
  venues: "#FFD580",
  dashboard: "#39FFD1",
  register: "#00E5FF",
  cart: "#3377FF",
  results: "#FFD580",
  about: "#39FFD1",
  contact: "#00E5FF",
  sponsors: "#FFD580",
  special: "#00E5FF",
};

/**
 * Non-blocking procedural Bifrost travel overlay.
 * - Never delays navigation or blocks pointer events.
 * - Skips initial load, admin routes, and reduced-motion users.
 * - Rapid navigation cancels the previous pulse and restarts cleanly.
 */
export function BifrostTransition({ activePage }: { activePage: PageRoute }) {
  const reducedMotion = useReducedMotion();
  const prevPageRef = useRef<PageRoute>(activePage);
  const timerRef = useRef<number | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [accent, setAccent] = useState("#00E5FF");
  const [active, setActive] = useState(false);

  const enabled =
    visualConfig.livingBifrost &&
    visualConfig.pageTransitions &&
    phase3VisualConfig.cinematicTransitions &&
    phase3VisualConfig.bifrostTunnel &&
    !reducedMotion;

  useEffect(() => {
    const prev = prevPageRef.current;
    prevPageRef.current = activePage;

    if (!enabled) return;
    if (prev === activePage) return;
    // Skip admin pages and protected Meet Our Team convergence entry
    if (activePage === "admin" || prev === "admin") return;

    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const durationMs = isMobile ? 380 : 640;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setAccent(ROUTE_ACCENTS[activePage] ?? "#00E5FF");
    setPulseKey((k) => k + 1);
    setActive(true);

    timerRef.current = window.setTimeout(() => {
      setActive(false);
      timerRef.current = null;
    }, durationMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activePage, enabled]);

  if (!enabled || !active) return null;

  return (
    <div
      key={pulseKey}
      aria-hidden="true"
      className="bifrost-transition-overlay bifrost-transition-overlay--active"
      style={{ "--transition-accent": accent } as CSSProperties}
    >
      <div className="bifrost-transition-core" />
      <div className="bifrost-transition-rays" />
      <div className="bifrost-transition-ring" />
    </div>
  );
}
