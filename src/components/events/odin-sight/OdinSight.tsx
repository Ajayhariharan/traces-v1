import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, MapPin, Search, X } from "lucide-react";
import { getRealmByClub, YGGDRASIL_REALMS, type RealmVisualConfig } from "@/config/realmVisuals";
import type { EventItem } from "@/data/events";
import { WorldTree } from "../WorldTree";
import { OdinEyeIcon } from "./OdinEyeIcon";

export type OdinSightPhase =
  | "inactive"
  | "activating"
  | "overview"
  | "travelling"
  | "returning";

interface OdinSightProps {
  allEvents: EventItem[];
  currentRealmId: string;
  selectedDay: "all" | 1 | 2;
  selectedMode: "all" | "solo" | "team";
  selectedVenue: string;
  searchQuery: string;
  onTravelToRealm: (realmId: string, clubName: string, openEvent?: EventItem) => void;
  onResetFilters: () => void;
}

const OVERVIEW_POSITIONS: Record<string, { x: number; y: number; side: "left" | "right" }> = {
  asgard: { x: 50, y: 11, side: "right" },
  alfheim: { x: 24, y: 22, side: "right" },
  muspelheim: { x: 76, y: 26, side: "left" },
  vanaheim: { x: 23, y: 42, side: "right" },
  midgard: { x: 50, y: 47, side: "right" },
  niflheim: { x: 77, y: 50, side: "left" },
  jotunheim: { x: 25, y: 66, side: "right" },
  svartalfheim: { x: 75, y: 71, side: "left" },
  helheim: { x: 50, y: 84, side: "right" },
};

export function OdinSight({
  allEvents,
  currentRealmId,
  selectedDay,
  selectedMode,
  selectedVenue,
  searchQuery,
  onTravelToRealm,
  onResetFilters,
}: OdinSightProps) {
  const [phase, setPhase] = useState<OdinSightPhase>("inactive");
  const [hoveredRealmId, setHoveredRealmId] = useState<string | null>(null);
  const [mobilePreviewRealmId, setMobilePreviewRealmId] = useState<string | null>(null);
  const [previousRealmId, setPreviousRealmId] = useState<string>(currentRealmId);
  const [overviewSearch, setOverviewSearch] = useState("");
  const [pulseOrigin, setPulseOrigin] = useState<{ x: number; y: number } | null>(null);
  const [pupilOffset, setPupilOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isButtonHovered, setIsButtonHovered] = useState(false);

  const fabRef = useRef<HTMLButtonElement | null>(null);
  const savedScrollYRef = useRef(0);
  const prevBodyOverflowRef = useRef("");
  const timersRef = useRef<number[]>([]);
  const hoverCloseTimerRef = useRef<number | null>(null);

  const isOpen = phase !== "inactive";
  const effectiveQuery = (overviewSearch || searchQuery).trim().toLowerCase();

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  // Compute eligible events per club independently of active single-club filter
  const eligibleEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (selectedVenue !== "all" && (ev.venue ?? "TCE Campus") !== selectedVenue) return false;
      if (selectedDay !== "all" && ev.day !== selectedDay) return false;
      if (selectedMode === "solo" && ev.mode === "team") return false;
      if (selectedMode === "team" && ev.mode === "solo") return false;
      if (effectiveQuery) {
        const hay = `${ev.title} ${ev.tagline} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase();
        if (!hay.includes(effectiveQuery)) return false;
      }
      return true;
    });
  }, [allEvents, selectedVenue, selectedDay, selectedMode, effectiveQuery]);

  const eventsByRealm = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const realm of YGGDRASIL_REALMS) {
      const target = realm.clubName.toLowerCase();
      map[realm.id] = eligibleEvents.filter((ev) => (ev.club ?? "").toLowerCase() === target);
    }
    return map;
  }, [eligibleEvents]);

  const highlightedRealmIds = useMemo(() => {
    const set = new Set<string>();
    if (!effectiveQuery) return set;
    for (const ev of eligibleEvents) {
      set.add(getRealmByClub(ev.club).id);
    }
    return set;
  }, [effectiveQuery, eligibleEvents]);

  const restoreScrollLock = useCallback(() => {
    document.body.style.overflow = prevBodyOverflowRef.current;
  }, []);

  const openOdinSight = useCallback(() => {
    if (phase !== "inactive") return;
    clearAllTimers();

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    savedScrollYRef.current = window.scrollY;
    setPreviousRealmId(currentRealmId);
    setHoveredRealmId(null);
    setMobilePreviewRealmId(null);
    setOverviewSearch("");

    prevBodyOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rect = fabRef.current?.getBoundingClientRect();
    if (rect && !reduced) {
      setPulseOrigin({
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
      });
    } else {
      setPulseOrigin(null);
    }

    if (reduced) {
      setPhase("overview");
      return;
    }

    setPhase("activating");
    const t1 = window.setTimeout(() => setPhase("overview"), 200);
    const t2 = window.setTimeout(() => setPulseOrigin(null), 920);
    timersRef.current.push(t1, t2);
  }, [phase, clearAllTimers, currentRealmId]);

  const closeOdinSight = useCallback(() => {
    if (phase === "inactive" || phase === "returning") return;
    clearAllTimers();
    setHoveredRealmId(null);
    setMobilePreviewRealmId(null);
    setPulseOrigin(null);

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      restoreScrollLock();
      setPhase("inactive");
      window.scrollTo({ top: savedScrollYRef.current });
      fabRef.current?.focus();
      return;
    }

    setPhase("returning");
    const id = window.setTimeout(() => {
      restoreScrollLock();
      setPhase("inactive");
      window.scrollTo({ top: savedScrollYRef.current });
      fabRef.current?.focus();
    }, 340);
    timersRef.current.push(id);
  }, [phase, clearAllTimers, restoreScrollLock]);

  const travelTo = useCallback(
    (realm: RealmVisualConfig, eventToOpen?: EventItem) => {
      if (phase === "travelling") return;
      clearAllTimers();
      setHoveredRealmId(null);
      setMobilePreviewRealmId(null);

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      if (reduced) {
        restoreScrollLock();
        setPhase("inactive");
        onTravelToRealm(realm.id, realm.clubName, eventToOpen);
        return;
      }

      setPhase("travelling");
      const id = window.setTimeout(() => {
        restoreScrollLock();
        setPhase("inactive");
        onTravelToRealm(realm.id, realm.clubName, eventToOpen);
      }, 620);
      timersRef.current.push(id);
    },
    [phase, clearAllTimers, restoreScrollLock, onTravelToRealm]
  );

  // Subtle iris pupil tracking when pointer is near the floating Eye button
  useEffect(() => {
    if (isOpen) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) return;

    const onMove = (e: PointerEvent) => {
      const btn = fabRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 260) {
        const strength = (1 - dist / 260) * 3.2;
        setPupilOffset({
          x: (dx / (dist || 1)) * strength,
          y: (dy / (dist || 1)) * strength,
        });
      } else {
        setPupilOffset({ x: 0, y: 0 });
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [isOpen]);

  // Global keyboard shortcuts: O toggles, Escape closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closeOdinSight();
        return;
      }

      if ((e.key === "o" || e.key === "O") && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (isOpen) closeOdinSight();
        else openOdinSight();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, openOdinSight, closeOdinSight]);

  // Cleanup scroll lock & timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      restoreScrollLock();
    };
  }, [clearAllTimers, restoreScrollLock]);

  const handleMarkerEnter = (realmId: string) => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    setHoveredRealmId(realmId);
  };

  const handleMarkerLeave = (realmId: string) => {
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoveredRealmId((prev) => (prev === realmId ? null : prev));
    }, 240);
  };

  const activeMobileRealm = mobilePreviewRealmId
    ? YGGDRASIL_REALMS.find((r) => r.id === mobilePreviewRealmId) ?? null
    : null;

  const overlayClasses = [
    "odin-sight-overlay",
    phase === "overview" ? "odin-sight-overlay--visible" : "",
    phase === "travelling" ? "odin-sight-overlay--travelling" : "",
    phase === "returning" ? "odin-sight-overlay--returning" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      {/* Floating Eye of Odin Activation Button */}
      <button
        ref={fabRef}
        type="button"
        onClick={() => (isOpen ? closeOdinSight() : openOdinSight())}
        onMouseEnter={() => setIsButtonHovered(true)}
        onMouseLeave={() => setIsButtonHovered(false)}
        onFocus={() => setIsButtonHovered(true)}
        onBlur={() => setIsButtonHovered(false)}
        aria-label="Activate Odin's Sight – View all competition realms"
        aria-expanded={isOpen}
        className={`odin-eye-fab cursor-pointer ${
          phase === "activating" ? "odin-eye-fab--compress" : ""
        }`}
      >
        <OdinEyeIcon pupilOffset={pupilOffset} bright={isButtonHovered || isOpen} />

        <div className="odin-eye-tooltip hidden sm:block">
          <p className="yg-font-realm text-[11px] font-bold tracking-[0.14em] text-[#FFD166]">
            ODIN’S SIGHT
          </p>
          <p className="yg-font-mono mt-0.5 text-[10px] text-[#CBD5E1]">
            Reveal all 9 clubs <span className="ml-1 rounded border border-[#FFD166]/40 px-1 text-[#FFD166]">O</span>
          </p>
        </div>
      </button>

      {/* Expanding golden divine pulse wave */}
      {pulseOrigin ? (
        <div
          aria-hidden="true"
          style={{ left: `${pulseOrigin.x}px`, top: `${pulseOrigin.y}px` }}
          className="odin-pulse-wave"
        />
      ) : null}

      {/* Bifrost travel beam */}
      {phase === "travelling" ? <div aria-hidden="true" className="odin-bifrost-beam" /> : null}

      {/* Full-Viewport All-Father's Vision Overview */}
      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Odin's Sight — Overview of all 9 Shristhi club realms"
          className={overlayClasses}
        >
          {/* Top Header */}
          <div className="odin-sight-header">
            <div className="hidden w-48 lg:block">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#FFD166]/80" />
                <input
                  type="text"
                  value={overviewSearch}
                  onChange={(e) => setOverviewSearch(e.target.value)}
                  placeholder="Seek a competition..."
                  aria-label="Seek a competition inside Odin's Sight"
                  className="odin-search-input"
                />
                {overviewSearch ? (
                  <button
                    type="button"
                    onClick={() => setOverviewSearch("")}
                    aria-label="Clear overview search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#94A3B8] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex-1 text-center">
              <h2 className="odin-sight-title text-xl sm:text-3xl">ODIN’S SIGHT</h2>
              <p className="yg-font-mono mt-0.5 text-[10px] tracking-[0.2em] text-[#CBD5E1] uppercase sm:text-[11px]">
                All realms stand revealed ·{" "}
                <strong className="text-[#FFD166]">
                  {YGGDRASIL_REALMS.length} Clubs · {eligibleEvents.length} Competitions
                </strong>
              </p>
            </div>

            <button
              type="button"
              onClick={closeOdinSight}
              aria-label="Return to previous exploration position"
              className="odin-return-btn shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Return</span>
            </button>
          </div>

          {/* Mobile Search Bar */}
          <div className="relative z-20 px-4 pb-1 lg:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#FFD166]/80" />
              <input
                type="text"
                value={overviewSearch}
                onChange={(e) => setOverviewSearch(e.target.value)}
                placeholder="Seek a competition..."
                aria-label="Seek a competition"
                className="odin-search-input"
              />
              {overviewSearch ? (
                <button
                  type="button"
                  onClick={() => setOverviewSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#94A3B8]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Central Yggdrasil Overview Stage */}
          <div className="odin-map-stage">
            <WorldTree
              activeRealmId={hoveredRealmId ?? mobilePreviewRealmId ?? previousRealmId}
              highlightedRealmIds={highlightedRealmIds}
            />

            {/* DESKTOP: Simultaneous Interactive Markers for All 9 Clubs */}
            <div className="hidden h-full w-full lg:block">
              {YGGDRASIL_REALMS.map((realm) => {
                const pos = OVERVIEW_POSITIONS[realm.id] ?? { x: 50, y: 50, side: "right" as const };
                const realmEvents = eventsByRealm[realm.id] ?? [];
                const isHere = previousRealmId === realm.id;
                const isHovered = hoveredRealmId === realm.id;
                const isDimmed =
                  Boolean(effectiveQuery) && !highlightedRealmIds.has(realm.id);

                const markerStyle = {
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  "--m-color": realm.primaryColor,
                  "--m-glow": realm.glowRgba,
                } as CSSProperties;

                return (
                  <div
                    key={realm.id}
                    style={markerStyle}
                    className={`odin-marker ${isHovered ? "odin-marker--hovered" : ""} ${
                      isDimmed ? "odin-marker--dimmed" : ""
                    }`}
                    onMouseEnter={() => handleMarkerEnter(realm.id)}
                    onMouseLeave={() => handleMarkerLeave(realm.id)}
                  >
                    <button
                      type="button"
                      onFocus={() => handleMarkerEnter(realm.id)}
                      onClick={() => travelTo(realm)}
                      className="odin-marker-btn cursor-pointer"
                    >
                      {isHere ? <span aria-hidden="true" className="odin-here-ring" /> : null}

                      {realm.imagePath ? (
                        <img
                          src={`${import.meta.env.BASE_URL}${realm.imagePath}`}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full border object-cover"
                          style={{ borderColor: realm.primaryColor }}
                        />
                      ) : (
                        <span
                          style={{
                            borderColor: realm.primaryColor,
                            color: realm.primaryColor,
                          }}
                          className="yg-font-realm flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-[#070311] text-base font-bold"
                        >
                          {realm.runeGlyph}
                        </span>
                      )}

                      <div className="pr-1 text-left leading-tight">
                        <p
                          style={{ color: realm.primaryColor }}
                          className="yg-font-realm text-xs font-bold tracking-[0.1em] uppercase"
                        >
                          {realm.subtitle}
                        </p>
                        <p className="yg-font-mono text-[9px] text-[#CBD5E1] uppercase">
                          {realm.realmName} · {String(realmEvents.length).padStart(2, "0")}
                        </p>
                        {isHere ? (
                          <p className="yg-font-mono mt-0.5 flex items-center gap-0.5 text-[9px] font-bold text-[#FFD166]">
                            <MapPin className="h-2.5 w-2.5" /> YOU ARE HERE
                          </p>
                        ) : null}
                      </div>
                    </button>

                    {/* Floating Competition Preview Card */}
                    {isHovered ? (
                      <div
                        className={`odin-preview-card ${
                          pos.side === "left"
                            ? "odin-preview-card--left"
                            : "odin-preview-card--right"
                        }`}
                      >
                        <div className="border-b border-white/10 pb-2">
                          <p
                            style={{ color: realm.primaryColor }}
                            className="yg-font-realm text-xs font-bold tracking-[0.12em] uppercase"
                          >
                            {realm.runeGlyph} {realm.subtitle}
                          </p>
                          <p className="yg-font-mono text-[10px] text-[#94A3B8] uppercase">
                            {realm.realmName} · {realmEvents.length} Matching
                          </p>
                        </div>

                        {realmEvents.length === 0 ? (
                          <div className="py-3 text-center">
                            <p className="text-xs text-[#94A3B8]">No matching events</p>
                            <button
                              type="button"
                              onClick={() => {
                                setOverviewSearch("");
                                onResetFilters();
                              }}
                              className="mt-1.5 cursor-pointer text-[11px] font-bold text-[#FFD166] hover:underline"
                            >
                              Clear filters
                            </button>
                          </div>
                        ) : (
                          <ul className="mt-2 space-y-1">
                            {realmEvents.slice(0, 4).map((ev, idx) => (
                              <li key={ev.slug}>
                                <button
                                  type="button"
                                  onClick={() => travelTo(realm, ev)}
                                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-white hover:bg-white/10"
                                >
                                  <span className="truncate">
                                    <span
                                      style={{ color: realm.primaryColor }}
                                      className="yg-font-mono mr-1.5 text-[10px]"
                                    >
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    {ev.title}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3 shrink-0 opacity-70" />
                                </button>
                              </li>
                            ))}
                            {realmEvents.length > 4 ? (
                              <li className="yg-font-mono px-2 pt-0.5 text-[10px] text-[#94A3B8]">
                                +{realmEvents.length - 4} more
                              </li>
                            ) : null}
                          </ul>
                        )}

                        <button
                          type="button"
                          onClick={() => travelTo(realm)}
                          style={{
                            borderColor: realm.primaryColor,
                            color: realm.primaryColor,
                          }}
                          className="yg-font-mono mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded border bg-white/5 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase hover:bg-white/10"
                        >
                          <span>Enter Realm</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* MOBILE: Scrollable Compact 9-Realm Map Grid */}
            <div className="relative z-10 grid h-full grid-cols-1 gap-2.5 overflow-y-auto px-1 pb-6 sm:grid-cols-2 lg:hidden">
              {YGGDRASIL_REALMS.map((realm) => {
                const realmEvents = eventsByRealm[realm.id] ?? [];
                const isHere = previousRealmId === realm.id;
                const isDimmed =
                  Boolean(effectiveQuery) && !highlightedRealmIds.has(realm.id);

                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => setMobilePreviewRealmId(realm.id)}
                    style={{
                      borderColor: realm.primaryColor,
                      background: "rgba(12, 5, 28, 0.9)",
                    }}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left ${
                      isDimmed ? "opacity-35" : ""
                    }`}
                  >
                    {realm.imagePath ? (
                      <img
                        src={`${import.meta.env.BASE_URL}${realm.imagePath}`}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-full border object-cover"
                        style={{ borderColor: realm.primaryColor }}
                      />
                    ) : (
                      <span
                        style={{
                          borderColor: realm.primaryColor,
                          color: realm.primaryColor,
                        }}
                        className="yg-font-realm flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-[#070311] text-lg font-bold"
                      >
                        {realm.runeGlyph}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <p
                        style={{ color: realm.primaryColor }}
                        className="yg-font-realm truncate text-xs font-bold tracking-[0.1em] uppercase"
                      >
                        {realm.subtitle}
                      </p>
                      <p className="yg-font-mono text-[10px] text-[#CBD5E1] uppercase">
                        {realm.realmName} · {realmEvents.length} Events
                      </p>
                      {isHere ? (
                        <p className="yg-font-mono text-[9px] font-bold text-[#FFD166]">
                          ● You are here
                        </p>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Instruction */}
          <p className="yg-font-mono relative z-20 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] text-center text-[10px] tracking-[0.2em] text-[#94A3B8] uppercase">
            Select a club realm to travel · Press <span className="text-[#FFD166]">Esc</span> to return
          </p>

          {/* Mobile Tap-to-Preview Bottom Sheet */}
          {activeMobileRealm ? (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMobilePreviewRealmId(null)}
                className="fixed inset-0 z-30 bg-black/65 lg:hidden"
              />
              <div
                role="dialog"
                aria-label={`${activeMobileRealm.subtitle} preview`}
                style={{ borderColor: activeMobileRealm.primaryColor }}
                className="fixed inset-x-0 bottom-0 z-40 max-h-[65dvh] overflow-y-auto rounded-t-2xl border-t-2 bg-[#120726] p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] lg:hidden"
              >
                <div className="mb-3 flex items-start justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <p
                      style={{ color: activeMobileRealm.primaryColor }}
                      className="yg-font-realm text-sm font-bold tracking-[0.12em] uppercase"
                    >
                      {activeMobileRealm.runeGlyph} {activeMobileRealm.subtitle}
                    </p>
                    <p className="yg-font-mono text-[10px] text-[#CBD5E1] uppercase">
                      {activeMobileRealm.realmName} ·{" "}
                      {(eventsByRealm[activeMobileRealm.id] ?? []).length} Competitions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobilePreviewRealmId(null)}
                    aria-label="Close preview"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <ul className="space-y-1.5">
                  {(eventsByRealm[activeMobileRealm.id] ?? []).map((ev, idx) => (
                    <li key={ev.slug}>
                      <button
                        type="button"
                        onClick={() => travelTo(activeMobileRealm, ev)}
                        className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-white"
                      >
                        <span className="truncate">
                          <span
                            style={{ color: activeMobileRealm.primaryColor }}
                            className="yg-font-mono mr-2 text-[10px]"
                          >
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          {ev.title}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => travelTo(activeMobileRealm)}
                  style={{
                    backgroundColor: activeMobileRealm.primaryColor,
                    color: "#070311",
                  }}
                  className="yg-font-mono mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold tracking-[0.12em] uppercase"
                >
                  <span>Enter {activeMobileRealm.subtitle}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
