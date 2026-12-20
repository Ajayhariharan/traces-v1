import type { CSSProperties } from "react";
import { ArrowUpRight, Calendar, MapPin, Pin, User, Users, X } from "lucide-react";
import type { RealmVisualConfig } from "@/config/realmVisuals";
import type { EventItem } from "@/data/events";

interface RealmIslandProps {
  realm: RealmVisualConfig;
  events: EventItem[];
  totalCount: number;
  isProximity: boolean;
  isActive: boolean;
  isPinned: boolean;
  isDimmed: boolean;
  highlightQuery: string;
  onPointerEnterRealm: () => void;
  onPointerLeaveRealm: () => void;
  onTogglePin: () => void;
  onClosePin: () => void;
  onSelectEvent: (ev: EventItem) => void;
  registerNodeRef: (id: string, el: HTMLDivElement | null) => void;
}

/**
 * Central Midgard rune sanctuary rendered in crisp vector SVG right on the World Trunk.
 */
function MidgardSanctuary() {
  return (
    <svg
      viewBox="0 0 220 220"
      aria-hidden="true"
      className="relative z-[2] h-[82%] w-[82%] select-none"
    >
      <defs>
        <radialGradient id="mg-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E8FAFF" stopOpacity="0.95" />
          <stop offset="28%" stopColor="#00CFFF" stopOpacity="0.65" />
          <stop offset="68%" stopColor="#210B3D" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#070311" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="110" r="102" fill="url(#mg-core)" />
      <circle
        cx="110"
        cy="110"
        r="88"
        fill="none"
        stroke="#FFD166"
        strokeWidth="2"
        strokeOpacity="0.85"
      />
      <circle
        cx="110"
        cy="110"
        r="70"
        fill="none"
        stroke="#00CFFF"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      <polygon
        points="110,36 174,148 46,148"
        fill="none"
        stroke="#FFD166"
        strokeWidth="2.2"
        strokeOpacity="0.9"
      />
      <polygon
        points="110,184 174,72 46,72"
        fill="none"
        stroke="#00CFFF"
        strokeWidth="1.4"
        strokeOpacity="0.6"
      />
      <text
        x="110"
        y="124"
        textAnchor="middle"
        fill="#FFD166"
        fontSize="44"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="700"
      >
        ᛉ
      </text>
    </svg>
  );
}

export function RealmIsland({
  realm,
  events,
  totalCount,
  isProximity,
  isActive,
  isPinned,
  isDimmed,
  highlightQuery,
  onPointerEnterRealm,
  onPointerLeaveRealm,
  onTogglePin,
  onClosePin,
  onSelectEvent,
  registerNodeRef,
}: RealmIslandProps) {
  const showPanel = isActive || isPinned;
  const normalizedQuery = highlightQuery.trim().toLowerCase();

  const styleVars = {
    left: `${realm.xPercent}%`,
    top: `${realm.yPercent}%`,
    "--realm-primary": realm.primaryColor,
    "--realm-secondary": realm.secondaryColor,
    "--realm-glow": realm.glowRgba,
    "--realm-float-dur": `${realm.floatDurationSec}s`,
    "--realm-float-delay": `${realm.floatDelaySec}s`,
  } as CSSProperties;

  const nodeClasses = [
    "yg-realm-node",
    isProximity ? "yg-realm-node--proximity" : "",
    isActive ? "yg-realm-node--active" : "",
    isPinned ? "yg-realm-node--pinned" : "",
    isDimmed ? "yg-realm-node--dimmed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      id={`yggdrasil-realm-${realm.id}`}
      ref={(el) => registerNodeRef(realm.id, el)}
      style={styleVars}
      className={nodeClasses}
      onMouseEnter={onPointerEnterRealm}
      onMouseLeave={onPointerLeaveRealm}
    >
      <button
        type="button"
        onClick={onTogglePin}
        onFocus={onPointerEnterRealm}
        aria-expanded={showPanel}
        aria-label={`${realm.realmName}: ${realm.subtitle}, ${events.length} matching competitions`}
        className="yg-realm-trigger cursor-pointer"
      >
        <div className="yg-realm-orb">
          <div className="yg-realm-aura" aria-hidden="true" />
          <div className="yg-realm-ring" aria-hidden="true" />

          {realm.imagePath ? (
            <img
              src={`${import.meta.env.BASE_URL}${realm.imagePath}`}
              alt={`${realm.realmName} — ${realm.subtitle}`}
              loading={realm.id === "asgard" || realm.id === "alfheim" ? "eager" : "lazy"}
              draggable={false}
              className="yg-realm-art"
            />
          ) : (
            <MidgardSanctuary />
          )}
        </div>

        <div className="yg-realm-label">
          <p
            style={{ color: realm.primaryColor }}
            className="yg-font-realm text-sm font-bold tracking-[0.14em] uppercase"
          >
            {realm.subtitle}
          </p>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-white/90 uppercase">
            {realm.realmName}
          </p>
          <p className="yg-font-mono mt-0.5 text-[10px] text-[#CBD5E1]">
            {events.length === totalCount
              ? `${events.length} ${events.length === 1 ? "Competition" : "Competitions"}`
              : `${events.length} / ${totalCount} Matched`}
          </p>
        </div>
      </button>

      {/* Branch-connected competition list panel (desktop hover/pin reveal) */}
      {showPanel ? (
        <div
          role="region"
          aria-label={`${realm.realmName} competitions`}
          className={`yg-reveal-panel hidden lg:block ${
            realm.revealSide === "left" ? "yg-reveal-panel--left" : "yg-reveal-panel--right"
          }`}
        >
          <div className="mb-3 flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <p
                style={{ color: realm.primaryColor }}
                className="yg-font-realm flex items-center gap-1.5 text-sm font-bold tracking-[0.1em] uppercase"
              >
                <span>{realm.runeGlyph}</span>
                <span>{realm.subtitle}</span>
                {isPinned ? <Pin className="h-3 w-3 opacity-90" aria-hidden="true" /> : null}
              </p>
              <p className="yg-font-mono text-[10px] text-[#94A3B8] uppercase">
                {realm.realmName} · {events.length} shown
              </p>
            </div>
            {isPinned ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClosePin();
                }}
                aria-label={`Close ${realm.realmName} panel`}
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 text-[#CBD5E1] hover:border-[#FFD166] hover:text-[#FFD166]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {events.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#94A3B8]">
              No competitions match your active filters in {realm.realmName}.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {events.map((ev, idx) => {
                const isSearchMatch =
                  Boolean(normalizedQuery) &&
                  `${ev.title} ${ev.club ?? ""} ${ev.venue ?? ""}`
                    .toLowerCase()
                    .includes(normalizedQuery);

                return (
                  <li key={ev.slug}>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className={`yg-event-item cursor-pointer ${
                        isSearchMatch ? "yg-event-item--highlight" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-white">
                            <span
                              style={{ color: realm.primaryColor }}
                              className="yg-font-mono text-[10px]"
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate">{ev.title}</span>
                          </p>
                          <div className="yg-font-mono mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#94A3B8]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-2.5 w-2.5 text-[#00CFFF]" />
                              Day {ev.day}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {ev.mode === "solo" ? (
                                <User className="h-2.5 w-2.5" />
                              ) : (
                                <Users className="h-2.5 w-2.5" />
                              )}
                              {ev.mode === "solo"
                                ? "Solo"
                                : ev.mode === "team"
                                  ? "Group"
                                  : "Solo / Group"}
                            </span>
                            {ev.venue ? (
                              <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                                <MapPin className="h-2.5 w-2.5" />
                                <span className="truncate">{ev.venue}</span>
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <ArrowUpRight
                          style={{ color: realm.primaryColor }}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
