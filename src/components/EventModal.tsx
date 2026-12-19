import { useEffect } from "react";
import {
  Calendar,
  Clock,
  ExternalLink,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="hud-panel relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close event details"
          className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#C99A3E]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-12">
          <span className="inline-flex rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#C99A3E]">
            {category?.name ?? "Competition"} {event.club ? `· ${event.club} Club` : ""}
          </span>
          <h2
            id="event-details-title"
            className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl"
          >
            {event.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{event.description}</p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" /> Schedule
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              Day {event.day} · {event.timeDisplay ?? "TBA"}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              <MapPin className="h-3.5 w-3.5 text-[#C99A3E]" /> Venue
            </p>
            <p className="mt-1 text-xs font-semibold text-white">{event.venue ?? "TCE Campus"}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              {event.mode === "solo" ? (
                <User className="h-3.5 w-3.5 text-[#C99A3E]" />
              ) : (
                <Users className="h-3.5 w-3.5 text-[#C99A3E]" />
              )}
              Format
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              {event.mode === "solo"
                ? "Individual"
                : `${event.teamSize.min}–${event.teamSize.max} members`}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8]">
              <Clock className="h-3.5 w-3.5 text-[#60A5FA]" /> Duration
            </p>
            <p className="mt-1 text-xs font-semibold text-white">{event.duration ?? "See rulebook"}</p>
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <h3 className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
            Rules &amp; Guidelines
          </h3>
          <ul className="space-y-2 rounded-xl border border-white/10 bg-[#080B12]/70 p-4 text-sm text-[#CBD5E1]">
            {event.rules.map((rule, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="font-mono-hud text-xs font-semibold text-[#60A5FA]">
                  {String(i + 1).padStart(2, "0")}.
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {event.judgingCriteria && event.judgingCriteria.length > 0 ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-xs font-bold tracking-wider text-[#60A5FA] uppercase">
              Judging Criteria
            </h3>
            <div className="flex flex-wrap gap-2">
              {event.judgingCriteria.map((c, idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#CBD5E1]"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {event.disqualification && event.disqualification.length > 0 ? (
          <div className="mt-5 rounded-xl border border-[#9E1B32]/45 bg-[#9E1B32]/10 p-4 text-xs text-[#FCA5A5]">
            <p className="flex items-center gap-1.5 font-semibold uppercase">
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
          <div className="mt-6 space-y-2">
            <h3 className="text-xs font-bold tracking-wider text-[#CBD5E1] uppercase">
              Event Coordinators
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {event.coordinators.map((coord, idx) => (
                <div
                  key={`${coord.name}-${idx}`}
                  className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080B12]/70 p-3"
                >
                  {coord.photoUrl ? (
                    <img
                      src={coord.photoUrl}
                      alt={coord.name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs font-bold text-[#C99A3E]">
                      {coord.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{coord.name}</p>
                    {coord.phone ? (
                      <a
                        href={`tel:${coord.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1 font-mono-hud text-xs text-[#C99A3E] hover:underline"
                      >
                        <Phone className="h-3 w-3" /> {coord.phone}
                      </a>
                    ) : (
                      <p className="text-[11px] text-[#94A3B8]">
                        {coord.role ?? "Coordinator"}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
          <a
            href={siteConfig.urls.registration}
            target="_blank"
            rel="noopener noreferrer"
            className="glow-btn-assemble inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold text-white"
          >
            <span>Register for TRACES’27</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {event.rulebooks && event.rulebooks[0] ? (
            <a
              href={event.rulebooks[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 text-xs font-semibold text-white hover:border-[#C99A3E]"
            >
              <FileText className="h-4 w-4" />
              <span>Download Rulebook PDF</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
