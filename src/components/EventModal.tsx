import { useEffect } from "react";
import {
  Calendar,
  Clock,
  FileText,
  MapPin,
  Phone,
  ShieldAlert,
  User,
  Users,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { visualConfig } from "@/config/visual";
import type { EventItem } from "@/data/events";

export function EventModal({
  event,
  onClose,
}: {
  event: EventItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event) return null;

  const category = siteConfig.categories.find((c) => c.slug === event.categorySlug);
  const useBifrost = visualConfig.livingBifrost;

  if (useBifrost) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-details-title"
        className="fixed inset-0 z-[160] flex items-center justify-center bg-[#020408]/80 p-3 backdrop-blur-md sm:p-6"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bifrost-modal-surface relative flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden text-[#F4F6F8]"
        >
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tr" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--bl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--br" />

          <div className="flex items-start justify-between gap-3 border-b border-[#39FFD1]/18 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
            <div className="min-w-0">
              <span className="bifrost-badge bifrost-badge--emerald">
                {category?.name ?? "Mission"} {event.club ? `· ${event.club} Club` : ""}
              </span>
              <h2
                id="event-details-title"
                className="bifrost-title font-display mt-2.5 text-2xl font-extrabold sm:text-3xl"
              >
                {event.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event details"
              className="bifrost-btn-secondary inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#EAFBFF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
            <p className="text-sm leading-relaxed text-[#A1B4C5]">
              {event.description}
            </p>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bifrost-surface rounded-xl p-3">
                <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#A1B4C5] uppercase">
                  <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" /> Schedule
                </p>
                <p className="mt-1 text-xs font-bold text-[#F4F6F8]">
                  Day {event.day} · {event.timeDisplay ?? "TBA"}
                </p>
              </div>
              <div className="bifrost-surface rounded-xl p-3">
                <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#A1B4C5] uppercase">
                  <MapPin className="h-3.5 w-3.5 text-[#FFD580]" /> Venue
                </p>
                <p className="mt-1 text-xs font-bold text-[#F4F6F8]">
                  {event.venue ?? "TCE Campus"}
                </p>
              </div>
              <div className="bifrost-surface rounded-xl p-3">
                <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#A1B4C5] uppercase">
                  {event.mode === "solo" ? (
                    <User className="h-3.5 w-3.5 text-[#39FFD1]" />
                  ) : (
                    <Users className="h-3.5 w-3.5 text-[#39FFD1]" />
                  )}
                  Format
                </p>
                <p className="mt-1 text-xs font-bold text-[#F4F6F8]">
                  {event.mode === "solo"
                    ? "Individual"
                    : `${event.teamSize.min}–${event.teamSize.max} members`}
                </p>
              </div>
              <div className="bifrost-surface rounded-xl p-3">
                <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#A1B4C5] uppercase">
                  <Clock className="h-3.5 w-3.5 text-[#FFD580]" /> Duration
                </p>
                <p className="mt-1 text-xs font-bold text-[#F4F6F8]">
                  {event.duration ?? "See rulebook"}
                </p>
              </div>
            </div>

            {event.rules && event.rules.length > 0 ? (
              <div className="mt-6">
                <div className="bifrost-divider mb-4" />
                <h3 className="flex items-center gap-2 font-mono-hud text-[11px] font-bold tracking-[0.16em] text-[#39FFD1] uppercase">
                  <ShieldAlert className="h-4 w-4 text-[#00E5FF]" /> Rules &amp; Guidelines
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                  {event.rules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#39FFD1]" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {event.judgingCriteria && event.judgingCriteria.length > 0 ? (
              <div className="mt-5 space-y-2">
                <h3 className="font-mono-hud text-[11px] font-bold tracking-[0.16em] text-[#FFD580] uppercase">
                  Judging Criteria
                </h3>
                <div className="flex flex-wrap gap-2">
                  {event.judgingCriteria.map((c, idx) => (
                    <span key={idx} className="bifrost-chip px-3 py-1 text-xs font-semibold">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {event.disqualification && event.disqualification.length > 0 ? (
              <div className="mt-5 rounded-xl border border-[#FF596A]/40 bg-[#FF596A]/10 p-4 text-xs text-[#FECDD3]">
                <p className="flex items-center gap-1.5 font-bold uppercase text-[#FF596A]">
                  <ShieldAlert className="h-4 w-4" /> Disqualification Rules
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {event.disqualification.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {event.coordinators && event.coordinators.length > 0 ? (
              <div className="mt-6">
                <div className="bifrost-divider mb-4" />
                <h3 className="flex items-center gap-2 font-mono-hud text-[11px] font-bold tracking-[0.16em] text-[#FFD580] uppercase">
                  <Phone className="h-4 w-4" /> Student Coordinators
                </h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {event.coordinators.map((coord, idx) => (
                    <div
                      key={idx}
                      className="bifrost-surface flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#F4F6F8]">{coord.name}</span>
                      {coord.phone ? (
                        <a
                          href={`tel:${coord.phone.replace(/\s+/g, "")}`}
                          className="font-mono-hud font-semibold text-[#00E5FF] hover:text-[#39FFD1]"
                        >
                          {coord.phone}
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {event.rulebooks && event.rulebooks[0] ? (
              <div className="mt-6 flex justify-end border-t border-[#39FFD1]/18 pt-4">
                <a
                  href={event.rulebooks[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bifrost-btn-primary inline-flex h-10 items-center gap-2 px-5 text-xs font-semibold"
                >
                  <FileText className="h-4 w-4" />
                  <span>Download Rulebook PDF</span>
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-title"
      className="fixed inset-0 z-[160] flex items-center justify-center bg-black/72 p-3 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          borderStyle: "solid",
          borderColor: "transparent",
          borderWidth: "58px 42px",
          borderImageSource: 'url("/brand/dossier-scroll.png")',
          borderImageSlice: "130 95 130 95 fill",
          borderImageRepeat: "stretch",
        }}
        className="relative flex max-h-[88dvh] w-full max-w-3xl flex-col text-[#1c1612] drop-shadow-[0_32px_68px_rgba(0,0,0,0.92)]"
      >
        {/* Fixed Header inside top parchment area */}
        <div className="flex items-start justify-between gap-3 border-b border-[#5e493e]/30 px-2 pt-3 pb-3 sm:px-4 sm:pt-4">
          <div className="min-w-0">
            <span className="inline-flex rounded border border-[#0b4f40]/35 bg-[#0b4f40]/12 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold tracking-[0.14em] text-[#0b4f40] uppercase">
              {category?.name ?? "Mission"} {event.club ? `· ${event.club} Club` : ""}
            </span>
            <h2
              id="event-details-title"
              className="font-display mt-2 text-2xl font-extrabold text-[#16100c] sm:text-3xl"
            >
              {event.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#5e493e]/40 bg-[#f2e8dc]/75 text-[#1c1612] transition hover:bg-[#f2e8dc]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Internally Scrollable Parchment Body with slim custom antique-bronze scrollbar */}
        <div className="parchment-scroll flex-1 overflow-y-auto px-2 py-4 sm:px-4">
          <p className="text-sm leading-relaxed font-medium text-[#3b2e26]">
            {event.description}
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded border border-[#5e493e]/28 bg-[#f2e8dc]/55 p-3">
              <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#5e493e] uppercase">
                <Calendar className="h-3.5 w-3.5 text-[#0b4f40]" /> Schedule
              </p>
              <p className="mt-1 text-xs font-bold text-[#16100c]">
                Day {event.day} · {event.timeDisplay ?? "TBA"}
              </p>
            </div>
            <div className="rounded border border-[#5e493e]/28 bg-[#f2e8dc]/55 p-3">
              <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#5e493e] uppercase">
                <MapPin className="h-3.5 w-3.5 text-[#7c5c3e]" /> Venue
              </p>
              <p className="mt-1 text-xs font-bold text-[#16100c]">
                {event.venue ?? "TCE Campus"}
              </p>
            </div>
            <div className="rounded border border-[#5e493e]/28 bg-[#f2e8dc]/55 p-3">
              <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#5e493e] uppercase">
                {event.mode === "solo" ? (
                  <User className="h-3.5 w-3.5 text-[#0b4f40]" />
                ) : (
                  <Users className="h-3.5 w-3.5 text-[#0b4f40]" />
                )}
                Format
              </p>
              <p className="mt-1 text-xs font-bold text-[#16100c]">
                {event.mode === "solo"
                  ? "Individual"
                  : `${event.teamSize.min}–${event.teamSize.max} members`}
              </p>
            </div>
            <div className="rounded border border-[#5e493e]/28 bg-[#f2e8dc]/55 p-3">
              <p className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold tracking-[0.12em] text-[#5e493e] uppercase">
                <Clock className="h-3.5 w-3.5 text-[#7c5c3e]" /> Duration
              </p>
              <p className="mt-1 text-xs font-bold text-[#16100c]">
                {event.duration ?? "See rulebook"}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <h3 className="font-mono-hud text-[11px] font-extrabold tracking-[0.16em] text-[#0b4f40] uppercase">
              Rules &amp; Guidelines
            </h3>
            <ul className="space-y-2 rounded border border-[#5e493e]/28 bg-[#f2e8dc]/45 p-4 text-sm text-[#2c211a]">
              {event.rules.map((rule, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-mono-hud text-xs font-extrabold text-[#0b4f40]">
                    {String(i + 1).padStart(2, "0")}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {event.judgingCriteria && event.judgingCriteria.length > 0 ? (
            <div className="mt-5 space-y-2">
              <h3 className="font-mono-hud text-[11px] font-extrabold tracking-[0.16em] text-[#5e493e] uppercase">
                Judging Criteria
              </h3>
              <div className="flex flex-wrap gap-2">
                {event.judgingCriteria.map((c, idx) => (
                  <span
                    key={idx}
                    className="rounded border border-[#5e493e]/30 bg-[#f2e8dc]/65 px-3 py-1 text-xs font-semibold text-[#2c211a]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {event.disqualification && event.disqualification.length > 0 ? (
            <div className="mt-5 rounded border border-[#8b2635]/40 bg-[#8b2635]/10 p-4 text-xs text-[#641b25]">
              <p className="flex items-center gap-1.5 font-extrabold uppercase">
                <ShieldAlert className="h-4 w-4" /> Disqualification Rules
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {event.disqualification.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {event.coordinators.length > 0 ? (
            <div className="mt-5 space-y-2">
              <h3 className="font-mono-hud text-[11px] font-extrabold tracking-[0.16em] text-[#5e493e] uppercase">
                Mission Coordinators
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {event.coordinators.map((coord, idx) => (
                  <div
                    key={`${coord.name}-${idx}`}
                    className="flex items-center gap-3 rounded border border-[#5e493e]/28 bg-[#f2e8dc]/55 p-2.5"
                  >
                    {coord.photoUrl ? (
                      <img
                        src={coord.photoUrl}
                        alt={coord.name}
                        className="h-10 w-10 rounded-full border border-[#5e493e]/40 object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#5e493e]/40 bg-[#e6d7c4] text-xs font-bold text-[#0b4f40]">
                        {coord.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#16100c]">
                        {coord.name}
                      </p>
                      {coord.phone ? (
                        <a
                          href={`tel:${coord.phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 font-mono-hud text-xs font-semibold text-[#0b4f40] hover:underline"
                        >
                          <Phone className="h-3 w-3" /> {coord.phone}
                        </a>
                      ) : (
                        <p className="text-[11px] font-medium text-[#5e493e]">
                          {coord.role ?? "Coordinator"}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {event.rulebooks && event.rulebooks[0] ? (
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#5e493e]/28 pt-4 pb-1">
              <a
                href={event.rulebooks[0].url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded border border-[#5e493e]/45 bg-[#f2e8dc]/75 px-5 text-xs font-bold text-[#1c1612] transition hover:border-[#0b4f40] hover:bg-[#f7efe6]"
              >
                <FileText className="h-4 w-4 text-[#0b4f40]" />
                <span>Download Rulebook PDF</span>
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
