import { ArrowUpRight, Calendar, FileText, MapPin, User, Users } from "lucide-react";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";

export function EventCard({
  event,
  onSelect,
}: {
  event: EventItem;
  onSelect: (ev: EventItem) => void;
}) {
  const category = siteConfig.categories.find((c) => c.slug === event.categorySlug);

  return (
    <article className="hud-panel flex h-full flex-col justify-between rounded-xl p-5 transition-colors hover:border-[#38BDF8]/55">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-sky-300/20 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[#F472B6]">
            {category?.shortName ?? "Competition"}
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8]">
            {event.mode === "solo" ? (
              <User className="h-3 w-3" />
            ) : (
              <Users className="h-3 w-3" />
            )}
            {event.mode === "solo" ? "Solo" : event.mode === "team" ? "Group" : "Solo / Group"}
          </span>
        </div>

        <h3 className="font-display mt-3 text-base font-bold text-white">
          {event.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
          {event.tagline || event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-[#CBD5E1]">
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
            <span>
              Day {event.day} · {event.timeDisplay ?? "Time TBA"}
            </span>
          </p>
          <p className="flex items-start gap-1.5 leading-snug">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
            <span className="break-words">{event.venue ?? "TCE Campus"}</span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-sky-300/20 pt-3.5">
        <button
          type="button"
          onClick={() => onSelect(event)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:underline"
        >
          <span>View Details</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>

        {event.rulebooks && event.rulebooks[0] ? (
          <a
            href={event.rulebooks[0].url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-sky-300/20 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
          >
            <FileText className="h-3 w-3" />
            <span>Rulebook</span>
          </a>
        ) : null}
      </div>
    </article>
  );
}
