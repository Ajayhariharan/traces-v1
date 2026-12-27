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
            data-guide="close-event"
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
