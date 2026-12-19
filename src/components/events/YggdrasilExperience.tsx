import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  List,
  Search,
  User,
  Users,
  Calendar,
  MapPin,
  X,
} from "lucide-react";
import {
  getRealmByClub,
  YGGDRASIL_REALMS,
  type RealmVisualConfig,
} from "@/config/realmVisuals";
import type { EventItem } from "@/data/events";
import { CosmicParticles } from "./CosmicParticles";
import { EventsListView } from "./EventsListView";
import { OdinSight } from "./odin-sight/OdinSight";
import { RealmIsland } from "./RealmIsland";
import { RealmNavigation } from "./RealmNavigation";
import { WorldTree } from "./WorldTree";

interface YggdrasilExperienceProps {
  allEvents: EventItem[];
  filteredEvents: EventItem[];
  selectedCategory: string;
  selectedClub: string;
  selectedVenue: string;
  selectedDay: "all" | 1 | 2;
  selectedMode: "all" | "solo" | "team";
  searchQuery: string;
  onSelectCategory: (slug: string) => void;
  onSelectClub?: (club: string) => void;
  onClearClub: () => void;
  onClearVenue: () => void;
  onSelectDay: (day: "all" | 1 | 2) => void;
  onSelectMode: (mode: "all" | "solo" | "team") => void;
  onChangeSearch: (q: string) => void;
  onResetFilters: () => void;
  onSelectEvent: (ev: EventItem) => void;
}

const PROXIMITY_RADIUS_PX = 250;
const HOVER_INTENT_MS = 140;
const CLOSE_DELAY_MS = 360;

export function YggdrasilExperience({
  allEvents,
  filteredEvents,
  selectedClub,
  selectedVenue,
  selectedDay,
  selectedMode,
  searchQuery,
  onSelectClub,
  onClearClub,
  onClearVenue,
  onSelectDay,
  onSelectMode,
  onChangeSearch,
  onResetFilters,
  onSelectEvent,
}: YggdrasilExperienceProps) {
  const [viewMode, setViewMode] = useState<"realm" | "list">("realm");
  const [hoveredRealmId, setHoveredRealmId] = useState<string | null>(null);
  const [pinnedRealmId, setPinnedRealmId] = useState<string | null>(null);
  const [proximityRealmId, setProximityRealmId] = useState<string | null>(null);
  const [scrollActiveRealmId, setScrollActiveRealmId] = useState<string>("asgard");
  const [mobileSheetRealmId, setMobileSheetRealmId] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [bifrostFlash, setBifrostFlash] = useState(false);
  const [nebulaShift, setNebulaShift] = useState(0);

  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hoverTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const bifrostTimerRef = useRef<number | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const registerNodeRef = useCallback((id: string, el: HTMLDivElement | null) => {
    nodeRefs.current[id] = el;
  }, []);

  // Dynamically group competitions across all 9 Shristhi Clubs (The Nine Realms)
  const eventsByRealm = useMemo(() => {
    const map: Record<string, { filtered: EventItem[]; total: number }> = {};
    for (const realm of YGGDRASIL_REALMS) {
      const targetClub = realm.clubName.toLowerCase();
      map[realm.id] = {
        filtered: filteredEvents.filter((ev) => (ev.club ?? "").toLowerCase() === targetClub),
        total: allEvents.filter((ev) => (ev.club ?? "").toLowerCase() === targetClub).length,
      };
    }
    return map;
  }, [allEvents, filteredEvents]);

  // Highlight realms matching active search query
  const highlightedRealmIds = useMemo(() => {
    const set = new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return set;
    for (const ev of filteredEvents) {
      set.add(getRealmByClub(ev.club).id);
    }
    return set;
  }, [searchQuery, filteredEvents]);

  const ambientRealm: RealmVisualConfig = useMemo(() => {
    const targetId =
      pinnedRealmId ?? hoveredRealmId ?? proximityRealmId ?? scrollActiveRealmId ?? "asgard";
    return YGGDRASIL_REALMS.find((r) => r.id === targetId) ?? YGGDRASIL_REALMS[0]!;
  }, [pinnedRealmId, hoveredRealmId, proximityRealmId, scrollActiveRealmId]);

  const activeMobileRealm = mobileSheetRealmId
    ? YGGDRASIL_REALMS.find((r) => r.id === mobileSheetRealmId) ?? null
    : null;

  const clearHoverTimers = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handlePointerEnterRealm = useCallback((realmId: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredRealmId(realmId);
    }, HOVER_INTENT_MS);
  }, []);

  const handlePointerLeaveRealm = useCallback((realmId: string) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredRealmId((prev) => (prev === realmId ? null : prev));
    }, CLOSE_DELAY_MS);
  }, []);

  const triggerBifrost = useCallback(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    if (bifrostTimerRef.current !== null) {
      window.clearTimeout(bifrostTimerRef.current);
    }
    setBifrostFlash(true);
    bifrostTimerRef.current = window.setTimeout(() => {
      setBifrostFlash(false);
      bifrostTimerRef.current = null;
    }, 460);
  }, []);

  const handleJumpToRealm = useCallback(
    (realmId: string) => {
      const target = document.getElementById(`yggdrasil-realm-${realmId}`);
      if (viewMode !== "realm") {
        setViewMode("realm");
        window.setTimeout(() => {
          document
            .getElementById(`yggdrasil-realm-${realmId}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 80);
      } else if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setPinnedRealmId(realmId);
      setScrollActiveRealmId(realmId);
      triggerBifrost();
    },
    [viewMode, triggerBifrost]
  );

  const handleClubFilterClick = (club: string) => {
    if (club === "all") {
      onClearClub();
      setPinnedRealmId(null);
      return;
    }
    onSelectClub?.(club);
    const realm = getRealmByClub(club);
    handleJumpToRealm(realm.id);
  };

  // Cursor proximity sensor (desktop hover devices only)
  useEffect(() => {
    if (viewMode !== "realm") return;
    const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;

    let rafId: number | null = null;
    let lastX = -9999;
    let lastY = -9999;

    const evaluate = () => {
      rafId = null;
      let nearestId: string | null = null;
      let nearestDist = PROXIMITY_RADIUS_PX;

      for (const realm of YGGDRASIL_REALMS) {
        const el = nodeRefs.current[realm.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > window.innerHeight + 120) continue;
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dist = Math.hypot(lastX - cx, lastY - cy);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestId = realm.id;
        }
      }
      setProximityRealmId(nearestId);
    };

    const onMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(evaluate);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [viewMode]);

  // Scroll-driven nebula parallax & active realm tracker
  useEffect(() => {
    let rafId: number | null = null;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!reduced) {
          setNebulaShift(Math.min(200, window.scrollY * 0.04));
        }
        if (viewMode !== "realm") return;
        const viewportMid = window.innerHeight * 0.5;
        let closestId = scrollActiveRealmId;
        let closestDist = Infinity;

        for (const realm of YGGDRASIL_REALMS) {
          const el = nodeRefs.current[realm.id];
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          const dist = Math.abs(rect.top + rect.height * 0.5 - viewportMid);
          if (dist < closestDist) {
            closestDist = dist;
            closestId = realm.id;
          }
        }
        setScrollActiveRealmId(closestId);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [viewMode, scrollActiveRealmId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinnedRealmId(null);
        setHoveredRealmId(null);
        setMobileSheetRealmId(null);
        setSearchFocused(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
      clearHoverTimers();
      if (bifrostTimerRef.current !== null) window.clearTimeout(bifrostTimerRef.current);
    };
  }, []);

  const searchPreviewResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return filteredEvents.slice(0, 8);
  }, [filteredEvents, searchQuery]);

  const hasSearchQuery = searchQuery.trim().length > 0;

  return (
    <div
      style={{ "--yg-ambient-tint": ambientRealm.ambientTint } as CSSProperties}
      className="yggdrasil-page"
    >
      {/* Cosmic Backdrop + Nebula Parallax + Aurora */}
      <div className="yg-cosmic-bg" aria-hidden="true">
        <div
          className="yg-nebula"
          style={{ transform: `translate3d(0, ${-nebulaShift}px, 0)` }}
        />
        <div className="yg-aurora" />
        <div className="yg-ambient-tint" />
      </div>

      <CosmicParticles accentColor={ambientRealm.primaryColor} />

      <div
        aria-hidden="true"
        className={`yg-bifrost-flash ${bifrostFlash ? "yg-bifrost-flash--active" : ""}`}
      />

      {/* Sticky Compact HUD: Search + All 9 Clubs + Universal Filters + View Toggle */}
      <div className="yg-toolbar">
        <div className="yg-toolbar__inner">
          <div ref={searchContainerRef} className="relative w-full sm:w-64 lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#FFD166]/80" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Search clubs, events or venues..."
              aria-label="Search clubs, events or venues"
              className="yg-search-input"
            />
            {hasSearchQuery ? (
              <button
                type="button"
                onClick={() => onChangeSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#94A3B8] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}

            {searchFocused && hasSearchQuery ? (
              <div className="yg-search-dropdown p-1.5">
                {searchPreviewResults.length === 0 ? (
                  <div className="p-3 text-center">
                    <p className="text-xs font-semibold text-[#CBD5E1]">No competitions found.</p>
                    <button
                      type="button"
                      onClick={() => {
                        onResetFilters();
                        setSearchFocused(false);
                      }}
                      className="mt-2 cursor-pointer text-[11px] font-bold text-[#FFD166] hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-1">
                    {searchPreviewResults.map((ev) => {
                      const r = getRealmByClub(ev.club);
                      return (
                        <li key={ev.slug}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              handleJumpToRealm(r.id);
                              onSelectEvent(ev);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-white/10"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-white">{ev.title}</p>
                              <p
                                style={{ color: r.primaryColor }}
                                className="yg-font-mono text-[10px] uppercase"
                              >
                                {r.runeGlyph} {r.realmName} · {r.clubName} · Day {ev.day}
                              </p>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#FFD166]" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleClubFilterClick("all")}
              className={`yg-filter-pill cursor-pointer ${
                selectedClub === "all" ? "yg-filter-pill--active" : ""
              }`}
            >
              All 9 ({allEvents.length})
            </button>
            {YGGDRASIL_REALMS.map((realm) => (
              <button
                key={realm.id}
                type="button"
                onClick={() => handleClubFilterClick(realm.clubName)}
                className={`yg-filter-pill cursor-pointer ${
                  selectedClub === realm.clubName ? "yg-filter-pill--active" : ""
                }`}
              >
                <span aria-hidden="true" style={{ color: realm.primaryColor }}>
                  {realm.runeGlyph}
                </span>
                <span>{realm.clubName}</span>
              </button>
            ))}

            <span aria-hidden="true" className="mx-0.5 hidden h-4 w-px bg-white/15 sm:inline-block" />

            {(["all", 1, 2] as const).map((day) => (
              <button
                key={String(day)}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`yg-filter-pill cursor-pointer ${
                  selectedDay === day ? "yg-filter-pill--blue" : ""
                }`}
              >
                {day === "all" ? "All Days" : `Day ${day}`}
              </button>
            ))}

            {(["all", "solo", "team"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectMode(mode)}
                className={`yg-filter-pill cursor-pointer ${
                  selectedMode === mode ? "yg-filter-pill--active" : ""
                }`}
              >
                {mode === "all" ? "All" : mode === "solo" ? "Solo" : "Group"}
              </button>
            ))}

            {selectedVenue !== "all" ? (
              <button
                type="button"
                onClick={onClearVenue}
                className="yg-filter-pill yg-filter-pill--blue cursor-pointer"
              >
                <span>{selectedVenue}</span>
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <span className="yg-font-mono text-[10px] font-bold text-[#FFD166]">
              {filteredEvents.length} SHOWN
            </span>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "realm" ? "list" : "realm")}
              className="yg-filter-pill yg-filter-pill--blue cursor-pointer"
            >
              {viewMode === "realm" ? (
                <>
                  <List className="h-3 w-3" />
                  <span>List View</span>
                </>
              ) : (
                <>
                  <Compass className="h-3 w-3" />
                  <span>Realm View</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Introductory Yggdrasil Canopy Header */}
      <header className="yg-hero">
        <p className="yg-font-mono yg-entrance text-[11px] font-bold tracking-[0.28em] text-[#00CFFF] uppercase">
          TRACES’27 · {YGGDRASIL_REALMS.length} Shristhi Clubs · {filteredEvents.length} of{" "}
          {allEvents.length} Events
        </p>
        <h1 className="yg-hero__title yg-entrance-delay-1 mt-3 text-4xl sm:text-6xl lg:text-7xl">
          YGGDRASIL
        </h1>
        <p className="yg-font-realm yg-entrance-delay-1 mt-2 text-sm font-bold tracking-[0.24em] text-[#FFD166] uppercase sm:text-base">
          The Nine Realms of Shristhi
        </p>
        <p className="yg-entrance-delay-2 mx-auto mt-3 max-w-md text-xs text-[#CBD5E1] sm:text-sm">
          Follow the branches. Discover each club’s competitions.
        </p>

        {viewMode === "realm" ? (
          <div className="yg-scroll-cue mt-6 inline-flex flex-col items-center gap-1 text-[#FFD166]">
            <span className="yg-font-mono text-[10px] font-semibold tracking-[0.2em] uppercase">
              Descend All 9 Realms
            </span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </div>
        ) : null}
      </header>

      {/* Main Content */}
      {viewMode === "list" ? (
        <div className="relative z-10 mt-4">
          <EventsListView
            events={filteredEvents}
            onSelectEvent={onSelectEvent}
            onResetFilters={onResetFilters}
          />
        </div>
      ) : (
        <>
          {/* DESKTOP: 9-REALM WORLD TREE */}
          <div className="relative hidden lg:block">
            <RealmNavigation
              activeRealmId={pinnedRealmId ?? hoveredRealmId ?? scrollActiveRealmId}
              onJumpToRealm={handleJumpToRealm}
            />

            <div className="yg-world">
              <WorldTree
                activeRealmId={pinnedRealmId ?? hoveredRealmId ?? proximityRealmId}
                highlightedRealmIds={highlightedRealmIds}
              />

              {YGGDRASIL_REALMS.map((realm) => {
                const counts = eventsByRealm[realm.id] ?? { filtered: [], total: 0 };
                const isPinned = pinnedRealmId === realm.id;
                const isActive = hoveredRealmId === realm.id;
                const isProximity = proximityRealmId === realm.id;
                const isDimmed =
                  (hasSearchQuery && !highlightedRealmIds.has(realm.id)) ||
                  (selectedClub !== "all" && selectedClub !== realm.clubName);

                return (
                  <RealmIsland
                    key={realm.id}
                    realm={realm}
                    events={counts.filtered}
                    totalCount={counts.total}
                    isProximity={isProximity}
                    isActive={isActive}
                    isPinned={isPinned}
                    isDimmed={isDimmed}
                    highlightQuery={searchQuery}
                    onPointerEnterRealm={() => handlePointerEnterRealm(realm.id)}
                    onPointerLeaveRealm={() => handlePointerLeaveRealm(realm.id)}
                    onTogglePin={() => {
                      if (isPinned) {
                        setPinnedRealmId(null);
                      } else {
                        setPinnedRealmId(realm.id);
                      }
                    }}
                    onClosePin={() => setPinnedRealmId(null)}
                    onSelectEvent={onSelectEvent}
                    registerNodeRef={registerNodeRef}
                  />
                );
              })}
            </div>
          </div>

          {/* MOBILE / TABLET: 9-REALM VERTICAL WORLD TREE */}
          <div className="relative z-10 mx-auto max-w-xl px-4 pb-16 lg:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[3px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#FFD166]/65 to-[#00CFFF]/45"
            />

            <div className="relative space-y-8 py-6">
              {YGGDRASIL_REALMS.map((realm, idx) => {
                const counts = eventsByRealm[realm.id] ?? { filtered: [], total: 0 };
                const alignRight = idx % 2 === 1;
                const isDimmed =
                  (hasSearchQuery && !highlightedRealmIds.has(realm.id)) ||
                  (selectedClub !== "all" && selectedClub !== realm.clubName);

                return (
                  <div
                    key={realm.id}
                    className={`flex items-center ${
                      alignRight ? "justify-end" : "justify-start"
                    } ${isDimmed ? "opacity-40" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => setMobileSheetRealmId(realm.id)}
                      style={{
                        borderColor: realm.primaryColor,
                        boxShadow: `0 8px 28px ${realm.glowRgba}`,
                      }}
                      className="flex w-[88%] cursor-pointer items-center gap-3.5 rounded-2xl border bg-[#100722]/92 p-3.5 text-left backdrop-blur-md active:scale-[0.98]"
                    >
                      {realm.imagePath ? (
                        <img
                          src={`${import.meta.env.BASE_URL}${realm.imagePath}`}
                          alt={realm.realmName}
                          loading="lazy"
                          className="h-16 w-16 shrink-0 rounded-full border object-cover"
                          style={{ borderColor: realm.primaryColor }}
                        />
                      ) : (
                        <span
                          style={{
                            borderColor: realm.primaryColor,
                            color: realm.primaryColor,
                          }}
                          className="yg-font-realm flex h-16 w-16 shrink-0 items-center justify-center rounded-full border bg-[#070311] text-2xl font-bold"
                        >
                          {realm.runeGlyph}
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p
                          style={{ color: realm.primaryColor }}
                          className="yg-font-realm text-sm font-bold tracking-[0.12em] uppercase"
                        >
                          {realm.subtitle}
                        </p>
                        <p className="text-xs font-semibold tracking-[0.08em] text-white/90 uppercase">
                          {realm.realmName}
                        </p>
                        <p className="yg-font-mono mt-0.5 text-[10px] text-[#CBD5E1]">
                          {counts.filtered.length}{" "}
                          {counts.filtered.length === 1 ? "Event" : "Events"} · Tap to explore
                        </p>
                      </div>
                      <ArrowUpRight
                        style={{ color: realm.primaryColor }}
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {activeMobileRealm ? (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMobileSheetRealmId(null)}
                className="yg-mobile-sheet-backdrop lg:hidden"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`${activeMobileRealm.realmName} competitions`}
                style={
                  { "--realm-primary": activeMobileRealm.primaryColor } as CSSProperties
                }
                className="yg-mobile-sheet lg:hidden"
              >
                <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p
                      style={{ color: activeMobileRealm.primaryColor }}
                      className="yg-font-realm text-base font-bold tracking-[0.12em] uppercase"
                    >
                      {activeMobileRealm.runeGlyph} {activeMobileRealm.subtitle}
                    </p>
                    <p className="text-xs text-[#CBD5E1]">
                      {activeMobileRealm.realmName} · {activeMobileRealm.atmosphereLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSheetRealmId(null)}
                    aria-label="Close realm sheet"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {(eventsByRealm[activeMobileRealm.id]?.filtered ?? []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">
                    No competitions match your active filters in {activeMobileRealm.clubName}.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {(eventsByRealm[activeMobileRealm.id]?.filtered ?? []).map((ev, idx) => (
                      <li key={ev.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileSheetRealmId(null);
                            onSelectEvent(ev);
                          }}
                          className="yg-event-item cursor-pointer p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white">
                                <span
                                  style={{ color: activeMobileRealm.primaryColor }}
                                  className="yg-font-mono mr-2 text-xs"
                                >
                                  {String(idx + 1).padStart(2, "0")}
                                </span>
                                {ev.title}
                              </p>
                              <div className="yg-font-mono mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-[#94A3B8]">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3 w-3 text-[#00CFFF]" />
                                  Day {ev.day}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  {ev.mode === "solo" ? (
                                    <User className="h-3 w-3" />
                                  ) : (
                                    <Users className="h-3 w-3" />
                                  )}
                                  {ev.mode === "solo"
                                    ? "Solo"
                                    : ev.mode === "team"
                                      ? "Group"
                                      : "Solo / Group"}
                                </span>
                                {ev.venue ? (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {ev.venue}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <ArrowUpRight
                              style={{ color: activeMobileRealm.primaryColor }}
                              className="mt-1 h-4 w-4 shrink-0"
                            />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}
        </>
      )}

      {/* Odin's Sight — All-Father's Vision Overview */}
      <OdinSight
        allEvents={allEvents}
        currentRealmId={pinnedRealmId ?? hoveredRealmId ?? scrollActiveRealmId}
        selectedDay={selectedDay}
        selectedMode={selectedMode}
        selectedVenue={selectedVenue}
        searchQuery={searchQuery}
        onTravelToRealm={(realmId, clubName, openEvent) => {
          onSelectClub?.(clubName);
          handleJumpToRealm(realmId);
          if (openEvent) {
            window.setTimeout(() => onSelectEvent(openEvent), 120);
          }
        }}
        onResetFilters={onResetFilters}
      />
    </div>
  );
}
