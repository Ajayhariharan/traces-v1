import { StaticEffectsContext } from "@/lib/adaptiveQuality";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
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
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );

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
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const staticEffects = useContext(StaticEffectsContext);
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (staticEffects || reduced || selectedRealm) return;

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
  }, [staticEffects, selectedRealm]);

  // Close open scroll on Escape
  useEffect(() => {
    if (!selectedRealm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRealm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedRealm]);

  // Responsive 3D globe radius
  const radius = viewportW < 640 ? 150 : viewportW < 1024 ? 225 : 275;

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
    <div data-gaja-realm={selectedRealm?.id ?? activeRealm.id} className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-transparent pt-16 pb-20 select-none">
      {/* Central Interactive 3D Globe Stage */}
      <div
        onPointerDown={handlePointerDown}
        aria-label="Rotating Nine Realms 3D globe around Shrishti — drag to spin, click any realm to open its scroll"
        className="relative flex w-full cursor-grab items-center justify-center active:cursor-grabbing"
        style={{ height: `${Math.max(430, radius * 2.15)}px` }}
      >
        {/* Center Shrishti centerpiece — back cards orbit behind it, front cards orbit in front */}
        <div
          aria-hidden="true"
          style={{ zIndex: 50 }}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-[#D4B074]/70 bg-[#071217]/90 shadow-[0_0_48px_rgba(212,176,116,0.35),0_12px_36px_rgba(0,0,0,0.88)] sm:h-40 sm:w-40 lg:h-48 lg:w-48">
            <img
              src={`${import.meta.env.BASE_URL}brand/shrishti-logo.png`}
              alt="Shrishti"
              draggable={false}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
          </div>
        </div>
        {positioned.map(({ realm, p }) => {
          const x = p.x * radius * 1.18;
          const y = p.y * radius * 0.94;
          const depthNorm = (p.z + 1) / 2; // 0 (back) -> 1 (front)
          const scale = 0.56 + depthNorm * 0.52;
          const opacity = 0.36 + depthNorm * 0.64;
          const zIndex = Math.round(depthNorm * 100);
          const count = (eventsByRealm[realm.id] ?? []).length;
          const isFront = realm.id === activeRealm.id;

          return (
            <button
              key={realm.id}
              type="button"
              onClick={() => handleOpenRealm(realm)}
              aria-label={`${realm.clubName} (${count} ${count === 1 ? "Mission" : "Missions"})`}
              title={realm.clubName}
              style={{
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: opacity.toFixed(3),
                zIndex,
              }}
              className="group absolute cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD166]"
            >
              {/* Circular Realm Logo Only */}
              <div
                className={`relative h-[86px] w-[86px] overflow-hidden rounded-full border-2 transition-[border-color,box-shadow,transform] duration-200 group-hover:scale-105 sm:h-[108px] sm:w-[108px] ${
                  isFront
                    ? "border-[#FFD166]/90 shadow-[0_18px_42px_rgba(0,0,0,0.85),0_0_30px_rgba(212,176,116,0.32)]"
                    : "border-[#D4B074]/45 shadow-[0_12px_28px_rgba(0,0,0,0.75)] group-hover:border-[#FFD166]/80"
                }`}
              >
                {realm.imagePath ? (
                  <img
                    src={`${import.meta.env.BASE_URL}${realm.imagePath.replace(/^\/+/, "")}`}
                    alt={realm.clubName}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#0f2422] font-display text-3xl font-bold text-[#6EE7B7]">
                    {realm.runeGlyph}
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Controls & Ordered Club Label */}
      <div className="relative z-20 mt-1 flex items-center gap-2 sm:gap-5">
        <button
          type="button"
          onClick={() => stepClub(-1)}
          aria-label="Previous club"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/45 bg-[#091214]/80 text-[#F2ECE1] backdrop-blur-md transition hover:border-[#FFD166] hover:text-[#FFD166] sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>

        <button
          type="button"
          onClick={() => setSelectedRealm(activeRealm)}
          data-guide="open-realm"
          className="min-w-[180px] cursor-pointer text-center sm:min-w-[280px]"
        >
          <p className="font-display text-sm font-bold tracking-[0.12em] text-[#F2ECE1] uppercase sm:text-base">
            {activeRealm.clubName}
          </p>
          <p className="mt-0.5 font-mono-hud text-[9.5px] tracking-[0.12em] text-[#8FA39A] uppercase sm:text-[10px] sm:tracking-[0.16em]">
            {activeIdx + 1} / {YGGDRASIL_REALMS.length} · Click a club to open scroll
          </p>
        </button>

        <button
          type="button"
          onClick={() => stepClub(1)}
          aria-label="Next club"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/45 bg-[#091214]/80 text-[#F2ECE1] backdrop-blur-md transition hover:border-[#FFD166] hover:text-[#FFD166] sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      </div>

      {/* Parchment Scroll opens directly IN FRONT of the rotating globe cards */}
      {selectedRealm ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedRealm.clubName} missions scroll`}
          onClick={() => setSelectedRealm(null)}
          className="pointer-events-auto fixed inset-0 z-[150] flex items-center justify-center bg-black/28 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              borderStyle: "solid",
              borderColor: "transparent",
              borderWidth: "60px 44px",
              borderImageSource: 'url("/brand/dossier-scroll.png")',
              borderImageSlice: "130 95 130 95 fill",
              borderImageRepeat: "stretch",
            }}
            className="relative flex max-h-[86dvh] w-full max-w-[540px] flex-col text-[#1c1612] drop-shadow-[0_32px_68px_rgba(0,0,0,0.92)]"
          >
            {/* Scroll Header — padded cleanly away from top roller & side edges */}
            <div className="flex items-start justify-between gap-3 border-b border-[#5e493e]/30 px-2 pt-3 pb-3 sm:px-4 sm:pt-4">
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.18em] text-[#0b4f40] uppercase">
                  {selectedEvents.length}{" "}
                  {selectedEvents.length === 1 ? "Mission" : "Missions"}
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-[#16100c]">
                  {selectedRealm.clubName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRealm(null)}
                aria-label="Close realm scroll"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#5e493e]/35 bg-[#f2e8dc]/75 text-[#1c1612] transition hover:bg-[#f2e8dc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Missions List inside the Parchment */}
            <div className="mt-3 flex-1 overflow-y-auto px-2 pb-4 sm:px-4 sm:pb-5">
              {selectedEvents.length === 0 ? (
                <p className="py-8 text-center text-sm font-medium text-[#4a3930]">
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
                        data-guide="realm-event"
                        className="group flex w-full cursor-pointer items-start justify-between gap-3 rounded border border-[#5e493e]/30 bg-[#f2e8dc]/45 p-3 text-left transition hover:border-[#0b4f40] hover:bg-[#f7efe6]/75"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-hud text-xs font-extrabold text-[#0b4f40]">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <p className="truncate font-display text-base font-bold text-[#16100c]">
                              {ev.title}
                            </p>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-hud text-[10.5px] font-medium text-[#4a3930]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[#0b4f40]" />
                              Day {ev.day} · {ev.timeDisplay ?? "TBA"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {ev.mode === "solo" ? (
                                <User className="h-3 w-3 text-[#5e493e]" />
                              ) : (
                                <Users className="h-3 w-3 text-[#5e493e]" />
                              )}
                              {ev.mode === "solo"
                                ? "Solo"
                                : `${ev.teamSize.min}–${ev.teamSize.max} Members`}
                            </span>
                            {ev.venue ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#5e493e]" />
                                {ev.venue}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#0b4f40] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
