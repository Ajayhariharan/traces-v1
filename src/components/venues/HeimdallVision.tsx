import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  Share2,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  CAMPUS_TOUR_EMBED_URL,
  OFFICIAL_TCE_TOUR_URL,
  slugifyVenue,
  TOUR_PROVIDER_NAME,
  TOUR_PROVIDER_URL,
} from "@/config/venueTourMapping";
import type { EventItem } from "@/data/events";
import { visitData } from "@/data/visit";
import type { EventFilterPreset } from "@/types/navigation";
import { BifrostTransition, type BifrostPhase } from "./bifrost/BifrostTransition";
import { HeimdallEye } from "./HeimdallEye";

type HeimdallPhase =
  | "directory"
  | BifrostPhase
  | "exploring"
  | "returning";

interface HeimdallVisionProps {
  allEvents: EventItem[];
  onSelectEvent?: (ev: EventItem) => void;
  onOpenEventsWithFilter: (preset: EventFilterPreset) => void;
}

export function HeimdallVision({
  allEvents,
  onSelectEvent,
  onOpenEventsWithFilter,
}: HeimdallVisionProps) {
  const [phase, setPhase] = useState<HeimdallPhase>("directory");
  const [isViewerMounted, setIsViewerMounted] = useState(false);
  const [viewerLoaded, setViewerLoaded] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [showWelcomeToast, setShowWelcomeToast] = useState(false);
  const [pulseOrigin, setPulseOrigin] = useState<{ x: number; y: number } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<"all" | 1 | 2>("all");
  const [modalVenueName, setModalVenueName] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const eyeBtnRef = useRef<HTMLButtonElement | null>(null);
  const immersiveRef = useRef<HTMLDivElement | null>(null);
  const savedScrollYRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const historyPushedRef = useRef(false);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  // Build real venue list dynamically from eventsData
  const allVenues = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const ev of allEvents) {
      const venue = ev.venue ?? "TCE Campus";
      const list = map.get(venue) ?? [];
      list.push(ev);
      map.set(venue, list);
    }
    return Array.from(map.entries())
      .map(([name, events]) => ({ name, id: slugifyVenue(name), events }))
      .sort((a, b) => b.events.length - a.events.length || a.name.localeCompare(b.name));
  }, [allEvents]);

  // Honor shared URL /venues?venue=<slug> on load (opens venue details modal, NOT 360° tour)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedSlug = params.get("venue");
    if (sharedSlug) {
      const match = allVenues.find((v) => v.id === sharedSlug);
      if (match) setModalVenueName(match.name);
    }
  }, [allVenues]);

  const filteredVenues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allVenues
      .map((v) => {
        const matchingEvents = v.events.filter((ev) => {
          if (selectedDay !== "all" && ev.day !== selectedDay) return false;
          if (!q) return true;
          const hay = `${v.name} ${ev.title} ${ev.club ?? ""} ${ev.tagline}`.toLowerCase();
          return hay.includes(q);
        });
        const venueMatchesName = Boolean(q && v.name.toLowerCase().includes(q));
        if (venueMatchesName && matchingEvents.length === 0) {
          return {
            ...v,
            events: v.events.filter((ev) =>
              selectedDay === "all" ? true : ev.day === selectedDay
            ),
          };
        }
        return { ...v, events: matchingEvents };
      })
      .filter((v) => (!q && selectedDay === "all" ? true : v.events.length > 0));
  }, [allVenues, searchQuery, selectedDay]);

  const modalVenue = modalVenueName
    ? allVenues.find((v) => v.name === modalVenueName) ?? null
    : null;

  const returnToDirectory = useCallback(
    (fromPopState = false) => {
      clearTimers();
      setShowWelcomeToast(false);

      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }

      if (!fromPopState && historyPushedRef.current) {
        historyPushedRef.current = false;
        window.history.back();
        return;
      }
      historyPushedRef.current = false;

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      if (reduced) {
        setPhase("directory");
        setIsViewerMounted(false);
        setViewerLoaded(false);
        window.scrollTo({ top: savedScrollYRef.current });
        eyeBtnRef.current?.focus();
        return;
      }

      setPhase("returning");
      const id = window.setTimeout(() => {
        setPhase("directory");
        setIsViewerMounted(false);
        setViewerLoaded(false);
        window.scrollTo({ top: savedScrollYRef.current });
        eyeBtnRef.current?.focus();
      }, 760);
      timersRef.current.push(id);
    },
    [clearTimers]
  );

  // Listen to browser Back button while in Heimdall's Vision
  useEffect(() => {
    const onPopState = () => {
      if (historyPushedRef.current || phase !== "directory") {
        historyPushedRef.current = false;
        returnToDirectory(true);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [phase, returnToDirectory]);

  const activateHeimdall = useCallback(() => {
    if (phase !== "directory") return;
    clearTimers();
    savedScrollYRef.current = window.scrollY;
    setModalVenueName(null);

    // Push compatible history state so browser Back returns to venue grid first
    const url = new URL(window.location.href);
    url.searchParams.set("view", "360");
    window.history.pushState({ heimdall360: true }, "", url.toString());
    historyPushedRef.current = true;

    // Start loading the real TCE 360° iframe immediately in the background
    setViewerLoaded(false);
    setIsViewerMounted(true);

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setPhase("exploring");
      return;
    }

    const rect = eyeBtnRef.current?.getBoundingClientRect();
    setPulseOrigin(
      rect
        ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
        : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.25 }
    );

    // 6-phase cinematic Bifrost transportation timeline (~3.3s total)
    setPhase("awakening");
    timersRef.current.push(
      window.setTimeout(() => setPhase("summoning"), 340),
      window.setTimeout(() => setPhase("lightning"), 1080),
      window.setTimeout(() => setPhase("bifrost"), 1540),
      window.setTimeout(() => setPhase("travelling"), 2080),
      window.setTimeout(() => {
        setPhase("revealing");
        setShowWelcomeToast(true);
      }, 2880),
      window.setTimeout(() => setPhase("exploring"), 3360),
      window.setTimeout(() => setShowWelcomeToast(false), 5400)
    );
  }, [phase, clearTimers]);

  const skipTransition = useCallback(() => {
    clearTimers();
    setPhase("exploring");
    setShowWelcomeToast(true);
    timersRef.current.push(window.setTimeout(() => setShowWelcomeToast(false), 2400));
  }, [clearTimers]);

  // Escape cancels transition or closes venue modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modalVenueName) {
          setModalVenueName(null);
        } else if (
          phase === "awakening" ||
          phase === "summoning" ||
          phase === "lightning" ||
          phase === "bifrost" ||
          phase === "travelling" ||
          phase === "revealing"
        ) {
          returnToDirectory();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalVenueName, phase, returnToDirectory]);

  // Track native fullscreen changes
  useEffect(() => {
    const onFs = () => {
      setIsNativeFullscreen(document.fullscreenElement === immersiveRef.current);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      document.body.style.overflow = "";
    };
  }, [clearTimers]);

  const toggleNativeFullscreen = async () => {
    const el = immersiveRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Safe fallback
    }
  };

  const handleShareVenue = async (venueName: string) => {
    const shareUrl = `${window.location.origin}/venues?venue=${slugifyVenue(venueName)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${venueName} — TRACES’27`,
          text: `Find ${venueName} events at TCE Madurai for TRACES’27.`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore cancel
    }
  };

  const isBifrostActive =
    phase === "awakening" ||
    phase === "summoning" ||
    phase === "lightning" ||
    phase === "bifrost" ||
    phase === "travelling" ||
    phase === "revealing";

  return (
    <div className="heimdall-page min-h-screen pt-24 pb-12 sm:pt-28">
      {/* =================================================================
          MODE 1 (DEFAULT): ODINFORCE VENUE DIRECTORY GRID
          Zero iframe mounted here!
          ================================================================= */}
      <div
        inert={isViewerMounted || isBifrostActive || undefined}
        className="mx-auto w-full max-w-7xl space-y-8 px-4 sm:px-8 lg:px-12"
      >
        {/* Header with prominent Heimdall's Eye activation control */}
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="hv-font-mono text-[11px] font-bold tracking-[0.22em] text-[#38DFFF] uppercase">
              Venue Directory · {siteConfig.venue} · {allVenues.length} Venues · {allEvents.length}{" "}
              Competitions
            </p>
            <h1 className="hv-title mt-1.5 text-3xl sm:text-5xl">Campus Venues</h1>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#C4C8D8] sm:text-sm">
              Browse every hall and competition below, or summon Heimdall’s Vision to enter the
              full-viewport 360° campus tour.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Primary Heimdall's Eye Button */}
            <button
              ref={eyeBtnRef}
              type="button"
              onClick={activateHeimdall}
              aria-label="Activate Heimdall's Vision — Explore TCE campus in 360 degrees"
              className="heimdall-launch-btn cursor-pointer"
            >
              <HeimdallEye size={48} />
              <div className="text-left leading-tight">
                <p className="hv-font-sub text-xs font-bold tracking-[0.12em] text-[#FFD166] uppercase">
                  Heimdall’s Vision
                </p>
                <p className="hv-font-mono text-[10px] text-[#C4C8D8]">
                  Explore Campus in 360°
                </p>
              </div>
            </button>

            <a
              href={visitData.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hv-pill hv-pill--cyan min-h-[46px] px-4"
            >
              <MapPin className="h-4 w-4" />
              <span>Google Maps Directions</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Compact Search & Day Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#FFD166]/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search competitions or venues..."
              aria-label="Search competitions or venues"
              className="hv-search"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#94A3B8] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", 1, 2] as const).map((day) => (
              <button
                key={String(day)}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`hv-pill cursor-pointer ${
                  selectedDay === day ? "hv-pill--active" : ""
                }`}
              >
                {day === "all" ? "All Days" : `Day ${day}`}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive 5-Column Venue Card Grid */}
        {filteredVenues.length === 0 ? (
          <div className="hv-panel p-10 text-center">
            <p className="hv-font-sub text-base font-bold text-[#FFD166]">No venues found</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Try clearing your search or switching back to All Days.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedDay("all");
              }}
              className="hv-pill hv-pill--active mt-4 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredVenues.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setModalVenueName(v.name)}
                className="hv-grid-card cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FFD166]/30 bg-[#FFD166]/10 text-[#FFD166]">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <span className="hv-font-mono text-[10px] font-bold text-[#38DFFF]">
                      {String(idx + 1).padStart(2, "0")} · {v.events.length}{" "}
                      {v.events.length === 1 ? "Event" : "Events"}
                    </span>
                  </div>

                  <h2 className="hv-font-sub mt-3 text-sm font-bold text-white">{v.name}</h2>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#B9B7CC]">
                    {v.events.map((e) => e.title).join(" · ")}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#FFD166]/15 pt-2.5">
                  <span className="hv-font-mono text-[10px] font-bold text-[#FFD166] uppercase">
                    View Details
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FFD166]" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Preserved Overall Championship Leaderboard & Participating Colleges */}
        <section className="grid gap-5 pt-4 lg:grid-cols-2">
          <div className="hv-panel flex items-start gap-4 p-6">
            <Trophy className="mt-0.5 h-6 w-6 shrink-0 text-[#FFD166]" />
            <div>
              <p className="hv-font-mono text-[11px] font-bold text-[#FFD166] uppercase">
                Awaiting Competition Days ({siteConfig.dates.displayShort})
              </p>
              <h3 className="hv-font-sub mt-1 text-lg font-bold text-white">
                Overall Championship Leaderboard
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C4C8D8]">
                Live intercollegiate trophy standings update on festival days once official judge
                results are verified and published.
              </p>
            </div>
          </div>

          <div className="hv-panel flex items-start gap-4 p-6">
            <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-[#4DE8FF]" />
            <div>
              <p className="hv-font-mono text-[11px] font-bold text-[#4DE8FF] uppercase">
                Intercollegiate Contingents
              </p>
              <h3 className="hv-font-sub mt-1 text-lg font-bold text-white">
                Participating Colleges
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C4C8D8]">
                Visiting college contingents are published as institutional registrations are
                verified. Contact the helpline desk to add an unlisted college.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Venue Details Modal (Clicking a normal card opens this — NOT the 360° tour) */}
      {modalVenue ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="venue-modal-title"
          onClick={() => setModalVenueName(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hv-panel max-h-[85dvh] w-full max-w-xl overflow-y-auto border-[#FFD166]/45 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="hv-font-mono text-[10px] font-bold tracking-[0.16em] text-[#38DFFF] uppercase">
                  {modalVenue.events.length}{" "}
                  {modalVenue.events.length === 1 ? "Competition" : "Competitions"}
                </p>
                <h2
                  id="venue-modal-title"
                  className="hv-font-sub mt-1 text-xl font-bold text-[#FFD166]"
                >
                  {modalVenue.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalVenueName(null)}
                aria-label="Close venue details"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white hover:border-[#FFD166]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-4 space-y-2.5">
              {modalVenue.events.map((ev) => (
                <li
                  key={ev.slug}
                  className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">{ev.title}</p>
                      <p className="hv-font-mono mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-[#94A3B8]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#4DE8FF]" />
                          Day {ev.day} · {ev.timeDisplay ?? "TBA"}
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
                      </p>
                    </div>
                    {onSelectEvent ? (
                      <button
                        type="button"
                        onClick={() => {
                          setModalVenueName(null);
                          onSelectEvent(ev);
                        }}
                        className="hv-pill hv-pill--active min-h-[30px] shrink-0 cursor-pointer px-2.5 text-[10px]"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              <a
                href={visitData.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hv-pill hv-pill--cyan"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Directions</span>
              </a>
              <button
                type="button"
                onClick={() => void handleShareVenue(modalVenue.name)}
                className="hv-pill cursor-pointer"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" />
                    <span>Copied Link</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Venue</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalVenueName(null);
                  onOpenEventsWithFilter({ venue: modalVenue.name });
                }}
                className="hv-pill cursor-pointer"
              >
                <span>Filter in Events</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* =================================================================
          MODE 2: FULL-VIEWPORT 360° IMMERSIVE VIEWER (Portal to document.body)
          Mounted only after Heimdall's Eye is clicked!
          ================================================================= */}
      {isViewerMounted && typeof document !== "undefined"
        ? createPortal(
            <div ref={immersiveRef} className="heimdall-immersive-view">
              {/* Minimal Top Toolbar (never covers built-in viewer corners) */}
              <div className="heimdall-immersive-bar">
                <button
                  type="button"
                  onClick={() => returnToDirectory()}
                  className="hv-pill hv-pill--active cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Return to Venues</span>
                </button>

                <div className="hidden text-center sm:block">
                  <p className="hv-font-sub text-xs font-bold tracking-[0.18em] text-[#FFD166] uppercase">
                    Heimdall’s Vision
                  </p>
                  <p className="hv-font-mono text-[9px] text-[#94A3B8] uppercase">
                    TCE · 360° Campus Explorer · by {TOUR_PROVIDER_NAME}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleNativeFullscreen()}
                    aria-label={isNativeFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    className="hv-pill cursor-pointer"
                  >
                    {isNativeFullscreen ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden md:inline">
                      {isNativeFullscreen ? "Exit" : "Fullscreen"}
                    </span>
                  </button>
                  <a
                    href={OFFICIAL_TCE_TOUR_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hv-pill hv-pill--cyan"
                  >
                    <span className="hidden sm:inline">Official Tour</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Main Real TCE 360° Campus iframe */}
              <div className="relative flex-1 min-h-0 w-full bg-[#070311]">
                {!viewerLoaded && phase === "exploring" ? (
                  <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
                    <span className="hv-font-mono rounded-full border border-[#FFD166]/40 bg-[#070311]/90 px-4 py-1 text-[10px] text-[#FFD166]">
                      Connecting to official TCE 360° campus tour…
                    </span>
                  </div>
                ) : null}

                {showWelcomeToast && phase === "exploring" ? (
                  <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center px-4">
                    <div className="rounded-full border border-[#FFD166]/45 bg-[#070311]/88 px-5 py-2 text-center backdrop-blur-md">
                      <p className="hv-font-sub text-xs font-bold tracking-[0.14em] text-[#FFD166] uppercase">
                        Welcome to TCE
                      </p>
                      <p className="text-[10px] text-[#C4C8D8]">
                        Select “Explore 360° Virtual Tour” if the provider welcome screen appears.
                      </p>
                    </div>
                  </div>
                ) : null}

                <iframe
                  title="Thiagarajar College of Engineering 360° Campus Tour"
                  src={CAMPUS_TOUR_EMBED_URL}
                  width="100%"
                  height="100%"
                  allow="fullscreen; gyroscope; accelerometer"
                  allowFullScreen
                  onLoad={() => setViewerLoaded(true)}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#FFD166]/15 bg-[#070311]/96 px-3 py-1 text-[10px] text-[#94A3B8]">
                <span>
                  Virtual tour provided by{" "}
                  <a
                    href={TOUR_PROVIDER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#FFD166] hover:underline"
                  >
                    {TOUR_PROVIDER_NAME}
                  </a>
                </span>
                <span className="hv-font-mono hidden sm:inline">
                  Drag to explore · Scroll to zoom
                </span>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Cinematic 6-Phase Bifrost Transportation Layer (Portal) */}
      {isBifrostActive && typeof document !== "undefined"
        ? createPortal(
            <BifrostTransition
              phase={phase}
              origin={pulseOrigin}
              onSkip={skipTransition}
            />,
            document.body
          )
        : null}

      {/* Reverse Return Portal Close Animation */}
      {phase === "returning" && typeof document !== "undefined"
        ? createPortal(
            <div aria-hidden="true" className="bifrost-return-overlay">
              <div className="bifrost-return-ring" />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
