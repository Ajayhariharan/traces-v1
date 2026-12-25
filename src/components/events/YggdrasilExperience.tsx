import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Calendar, ChevronLeft, ChevronRight, MapPin, User, Users, X } from "lucide-react";
import { YGGDRASIL_REALMS, type RealmVisualConfig } from "@/config/realmVisuals";
import type { EventItem } from "@/data/events";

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

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Evenly distribute N points across a 3D unit sphere using a Fibonacci lattice
 * (adjusted so the 9 realms never bunch at the poles and frame cleanly like a globe).
 */
function buildSpherePoints(count: number): Vec3[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const pts: Vec3[] = [];
  for (let i = 0; i < count; i++) {
    // Keep y within [-0.78, 0.78] so poles don't hide behind nav/bottom bars
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const y = t * 0.74;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
    });
  }
  return pts;
}

function rotatePoint(p: Vec3, yawRad: number, pitchRad: number): Vec3 {
  // Rotate around Y axis (yaw)
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;
  const y1 = p.y;

  // Rotate around X axis (pitch)
  const cosX = Math.cos(pitchRad);
  const sinX = Math.sin(pitchRad);
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

/**
 * Interactive 3D rotating globe for the Nine Realms of Shrishti.
 * Never pauses on hover. Drag in any direction or use arrows to spin the globe;
 * click any realm card to open its parchment scroll directly in front of the globe.
 */
export function YggdrasilExperience({
  allEvents,
  onSelectClub,
  onSelectEvent,
}: YggdrasilExperienceProps) {
  const [rot, setRot] = useState({ yaw: 0, pitch: 0.22 }); // radians
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedRealm, setSelectedRealm] = useState<RealmVisualConfig | null>(null);
  const [viewport, setViewport] = useState(() =>
    typeof window !== "undefined"
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 782 }
  );
  const viewportW = viewport.w;
  const viewportH = viewport.h;

  const draggingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const startRotRef = useRef({ yaw: 0, pitch: 0.22 });
  const movedRef = useRef(false);
  const lastTimeRef = useRef<number | null>(null);

  const spherePoints = useMemo(() => buildSpherePoints(YGGDRASIL_REALMS.length), []);

  const eventsByRealm = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const realm of YGGDRASIL_REALMS) {
      const club = realm.clubName.toLowerCase();
      map[realm.id] = allEvents.filter((ev) => (ev.club ?? "").toLowerCase() === club);
    }
    return map;
  }, [allEvents]);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Continuous 3D globe rotation — does NOT pause on hover
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) return;

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      if (!draggingRef.current && !document.hidden) {
        setRot((prev) => ({
          yaw: prev.yaw + dt * 0.26,
          pitch: 0.22 + Math.sin(now * 0.00032) * 0.14,
        }));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastTimeRef.current = null;
    };
  }, []);

  // Close open scroll on Escape
  useEffect(() => {
    if (!selectedRealm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRealm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedRealm]);

  // Responsive elliptical orbit radii — same continuous rotating orbital ring on mobile & desktop
  const isMobile = viewportW < 768;
  const rx = isMobile
    ? Math.max(122, Math.min(168, (viewportW - 104) / 2))
    : viewportW < 1024
      ? Math.min(340, Math.max(260, (viewportW - 180) / 2))
      : Math.min(540, Math.max(380, (viewportW - 210) / 2));
  const ry = isMobile
    ? Math.max(182, Math.min(228, (viewportH - 300) / 2))
    : viewportW < 1024
      ? Math.min(205, Math.max(175, (viewportH - 270) / 2))
      : Math.min(248, Math.max(210, (viewportH - 260) / 2));

  const handlePointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    movedRef.current = false;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    startRotRef.current = { ...rot };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = ev.clientX - startPosRef.current.x;
      const dy = ev.clientY - startPosRef.current.y;
      if (Math.hypot(dx, dy) > 6) movedRef.current = true;
      const nextPitch = Math.max(-0.9, Math.min(0.9, startRotRef.current.pitch - dy * 0.006));
      setRot({
        yaw: startRotRef.current.yaw + dx * 0.007,
        pitch: nextPitch,
      });
    };

    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const stepClub = (dir: number) => {
    const nextIdx = (activeIdx + dir + YGGDRASIL_REALMS.length) % YGGDRASIL_REALMS.length;
    setActiveIdx(nextIdx);
    const target = spherePoints[nextIdx]!;
    // Compute yaw that rotates the chosen realm directly toward the viewer (+z)
    const targetYaw = -Math.atan2(target.x, target.z);
    const targetPitch = Math.max(-0.6, Math.min(0.6, Math.asin(target.y)));
    setRot({ yaw: targetYaw, pitch: targetPitch });
  };

  const handleOpenRealm = (realm: RealmVisualConfig) => {
    if (movedRef.current) return;
    const idx = YGGDRASIL_REALMS.findIndex((r) => r.id === realm.id);
    if (idx >= 0) setActiveIdx(idx);
    setSelectedRealm(realm);
    onSelectClub?.(realm.clubName);
  };

  // Compute rotated positions for every realm card
  const positioned = YGGDRASIL_REALMS.map((realm, idx) => {
    const p = rotatePoint(spherePoints[idx]!, rot.yaw, rot.pitch);
    return { realm, p, idx };
  });

  const activeRealm = YGGDRASIL_REALMS[activeIdx]!;
  const selectedEvents = selectedRealm ? eventsByRealm[selectedRealm.id] ?? [] : [];

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-clip bg-transparent pt-20 pb-28 select-none sm:h-[100dvh] sm:overflow-hidden sm:pb-24">
      {/* Dynamic subtle ambient aura tinted to the active club's accent color */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse 52% 44% at 50% 48%, ${activeRealm.primaryColor}1c 0%, transparent 72%)`,
        }}
      />

      {/* Unified Continuous Rotating Orbital Stage (desktop & mobile) */}
      <div
        onPointerDown={handlePointerDown}
        aria-label="Orbiting Nine Realms ring around Shrishti — drag to rotate, click any realm to view missions"
        className="relative z-10 flex w-full cursor-grab items-center justify-center active:cursor-grabbing"
        style={{ height: `${Math.max(isMobile ? 450 : 500, ry * 2.45)}px` }}
      >
        <div
          aria-hidden="true"
          style={{
            width: `${rx * 2}px`,
            height: `${ry * 2}px`,
          }}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#39FFD1]/18 shadow-[inset_0_0_44px_rgba(0,229,255,0.06)]"
        />

        <div
          aria-hidden="true"
          style={{ zIndex: 40 }}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center"
        >
          <span
            className="block font-display text-2xl font-black tracking-[0.2em] text-transparent uppercase sm:text-5xl lg:text-6xl"
            style={{
              backgroundImage:
                "linear-gradient(180deg, #EAFBFF 0%, #39FFD1 52%, #FFD580 100%)",
              WebkitBackgroundClip: "text",
              filter:
                "drop-shadow(0 0 28px rgba(0,229,255,0.42)) drop-shadow(0 8px 24px rgba(0,0,0,0.9))",
            }}
          >
            Shrishti
          </span>
          <span className="mt-1 block font-mono-hud text-[9px] font-semibold tracking-[0.24em] text-[#A1B4C5]/85 uppercase sm:mt-1.5 sm:text-[10.5px] sm:tracking-[0.28em]">
            Nine Realms
          </span>
        </div>

        {positioned.map(({ realm, idx }) => {
          const baseAngle = (idx / YGGDRASIL_REALMS.length) * Math.PI * 2 + rot.yaw;
          const x = Math.cos(baseAngle) * rx;
          const y = Math.sin(baseAngle) * ry;
          const depthNorm = (Math.sin(baseAngle) + 1) / 2;
          const isFront = realm.id === activeRealm.id;
          const scale = isMobile
            ? isFront
              ? 1.04
              : 0.82 + depthNorm * 0.1
            : isFront
              ? 1.06
              : 0.86 + depthNorm * 0.1;
          const opacity = isFront ? 1 : 0.78 + depthNorm * 0.2;
          const zIndex = isFront ? 35 : Math.round(10 + depthNorm * 22);
          const count = (eventsByRealm[realm.id] ?? []).length;
          const accent = realm.primaryColor || "#39FFD1";

          return (
            <button
              key={realm.id}
              type="button"
              onClick={() => handleOpenRealm(realm)}
              style={{
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: opacity.toFixed(3),
                zIndex,
                borderColor: isFront ? accent : `${accent}55`,
                boxShadow: isFront
                  ? `0 18px 42px rgba(0,0,0,0.88), 0 0 26px ${accent}52, inset 0 1px 0 rgba(234,251,255,0.28)`
                  : `0 12px 26px rgba(0,0,0,0.75), 0 0 12px ${accent}1f`,
              }}
              className="group absolute flex w-[88px] cursor-pointer flex-col items-center rounded-2xl border bg-[#050d18]/92 px-1.5 py-1.5 text-center backdrop-blur-md transition-[border-color,box-shadow] duration-200 hover:bg-[#071827]/95 sm:w-[124px] sm:px-2 sm:py-2 lg:w-[132px] lg:px-2.5 lg:py-2"
            >
              <div
                style={{ borderColor: isFront ? accent : `${accent}70` }}
                className="relative h-[38px] w-[38px] overflow-hidden rounded-full border-2 sm:h-[46px] sm:w-[46px] lg:h-[52px] lg:w-[52px]"
              >
                {realm.imagePath ? (
                  <img
                    src={`${import.meta.env.BASE_URL}${realm.imagePath.replace(/^\/+/, "")}`}
                    alt={realm.clubName}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                ) : (
                  <div
                    style={{ color: accent }}
                    className="flex h-full w-full items-center justify-center bg-[#071827] font-display text-base font-bold sm:text-lg"
                  >
                    {realm.runeGlyph}
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15"
                />
              </div>

              <p className="mt-1 font-display text-[9.5px] leading-tight font-bold tracking-wide text-[#F4F6F8] sm:mt-1.5 sm:text-[11.5px]">
                {realm.clubName}
              </p>
              <p
                style={{ color: accent }}
                className="mt-0.5 hidden font-mono-hud text-[8.5px] leading-none font-semibold tracking-[0.1em] uppercase sm:block"
              >
                {realm.realmName}
              </p>
              <span className="mt-1 rounded-full border border-[#39FFD1]/32 bg-[#073B38]/45 px-1.5 py-0.5 font-mono-hud text-[7.5px] leading-none font-bold text-[#EAFBFF] sm:px-2 sm:text-[8.5px]">
                {count} {count === 1 ? "Ev" : "Evs"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Controls & Ordered Club Label — constrained cleanly inside 320px+ mobile viewports */}
      <div className="relative z-20 mt-2 flex w-full max-w-[440px] items-center justify-between gap-2 px-3 sm:mt-3 sm:gap-4 sm:px-0">
        <button
          type="button"
          onClick={() => stepClub(-1)}
          aria-label="Previous club"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#39FFD1]/45 bg-[#050d18]/88 text-[#EAFBFF] backdrop-blur-md transition hover:border-[#39FFD1] hover:text-[#39FFD1]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setSelectedRealm(activeRealm)}
          className="min-w-0 flex-1 cursor-pointer text-center"
        >
          <p className="truncate font-display text-xs font-bold tracking-[0.1em] text-[#F4F6F8] uppercase sm:text-sm">
            {activeRealm.clubName} ·{" "}
            <span style={{ color: activeRealm.primaryColor || "#FFD580" }}>
              {activeRealm.realmName}
            </span>
          </p>
          <p className="mt-0.5 font-mono-hud text-[9.5px] tracking-[0.12em] text-[#A1B4C5] uppercase sm:text-[10px]">
            {activeIdx + 1} / {YGGDRASIL_REALMS.length} · Tap to explore
          </p>
        </button>

        <button
          type="button"
          onClick={() => stepClub(1)}
          aria-label="Next club"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#39FFD1]/45 bg-[#050d18]/88 text-[#EAFBFF] backdrop-blur-md transition hover:border-[#39FFD1] hover:text-[#39FFD1]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Living Bifrost Realm Chamber Modal (replaces legacy parchment scroll) */}
      {selectedRealm ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedRealm.clubName} missions`}
          onClick={() => setSelectedRealm(null)}
          className="pointer-events-auto fixed inset-0 z-[150] flex items-center justify-center bg-[#020408]/78 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bifrost-modal-surface relative flex max-h-[84dvh] w-full max-w-[540px] flex-col overflow-hidden text-[#F4F6F8]"
          >
            <span aria-hidden="true" className="bifrost-corner bifrost-corner--tl" />
            <span aria-hidden="true" className="bifrost-corner bifrost-corner--tr" />
            <span aria-hidden="true" className="bifrost-corner bifrost-corner--bl" />
            <span aria-hidden="true" className="bifrost-corner bifrost-corner--br" />

            <div className="flex items-start justify-between gap-3 border-b border-[#39FFD1]/18 px-6 pt-5 pb-4">
              <div>
                <p
                  style={{ color: selectedRealm.primaryColor || "#39FFD1" }}
                  className="font-mono-hud text-[10px] font-bold tracking-[0.18em] uppercase"
                >
                  {selectedRealm.realmName} · {selectedEvents.length}{" "}
                  {selectedEvents.length === 1 ? "Mission" : "Missions"}
                </p>
                <h2 className="bifrost-title mt-1 font-display text-2xl font-extrabold">
                  {selectedRealm.clubName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRealm(null)}
                aria-label="Close realm missions"
                className="bifrost-btn-secondary inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#EAFBFF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:pb-6">
              {selectedEvents.length === 0 ? (
                <p className="py-8 text-center text-sm font-medium text-[#A1B4C5]">
                  No missions listed for this realm yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedEvents.map((ev, idx) => (
                    <li key={ev.slug}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRealm(null);
                          onSelectEvent(ev);
                        }}
                        className="bifrost-card group flex w-full cursor-pointer items-start justify-between gap-3 p-3.5 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-hud text-xs font-extrabold text-[#39FFD1]">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <p className="truncate font-display text-base font-bold text-[#F4F6F8]">
                              {ev.title}
                            </p>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-hud text-[10.5px] font-medium text-[#A1B4C5]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[#00E5FF]" />
                              Day {ev.day} · {ev.timeDisplay ?? "TBA"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {ev.mode === "solo" ? (
                                <User className="h-3 w-3 text-[#39FFD1]" />
                              ) : (
                                <Users className="h-3 w-3 text-[#39FFD1]" />
                              )}
                              {ev.mode === "solo"
                                ? "Solo"
                                : `${ev.teamSize.min}–${ev.teamSize.max} Members`}
                            </span>
                            {ev.venue ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#FFD580]" />
                                {ev.venue}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#39FFD1] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
