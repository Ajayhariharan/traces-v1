import { ArrowUpRight, Calendar, FileText, MapPin, User, Users } from "lucide-react";
import { getRealmByClub } from "@/config/realmVisuals";
import type { EventItem } from "@/data/events";

interface EventsListViewProps {
  events: EventItem[];
  onSelectEvent: (ev: EventItem) => void;
  onResetFilters: () => void;
}

/**
 * Accessible List View sharing the exact same filtered events state as Realm View.
 */
export function EventsListView({ events, onSelectEvent, onResetFilters }: EventsListViewProps) {
  if (events.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#FFD166]/25 bg-[#100722]/85 p-10 text-center">
        <p className="yg-font-realm text-lg font-bold text-[#FFD166]">No competitions found.</p>
        <p className="mt-2 text-xs text-[#CBD5E1]">
          Adjust your search query or clear active realm filters.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="yg-filter-pill yg-filter-pill--active mt-5 cursor-pointer px-5 py-2"
        >
          Clear Filters
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3 px-4 pb-16 sm:px-8">
      {events.map((ev, idx) => {
        const realm = getRealmByClub(ev.club);
        return (
          <article
            key={ev.slug}
            style={{ borderLeftColor: realm.primaryColor }}
            className="flex flex-col gap-3 rounded-lg border border-white/10 border-l-[3px] bg-[#100722]/84 p-4 backdrop-blur-md transition-colors hover:bg-[#190b34]/92 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{ color: realm.primaryColor }}
                  className="yg-font-mono text-xs font-bold"
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  style={{
                    color: realm.primaryColor,
                    borderColor: `${realm.primaryColor}55`,
                  }}
                  className="yg-font-mono rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase"
                >
                  {realm.runeGlyph} {realm.subtitle} · {realm.realmName}
                </span>
              </div>

              <h3 className="mt-1.5 text-base font-bold text-white sm:text-lg">{ev.title}</h3>
              <p className="mt-0.5 line-clamp-1 text-xs text-[#CBD5E1]">
                {ev.tagline || ev.description}
              </p>

              <div className="yg-font-mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#94A3B8]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#00CFFF]" />
                  Day {ev.day} · {ev.timeDisplay ?? "TBA"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" style={{ color: realm.primaryColor }} />
                  {ev.venue ?? "TCE Campus"}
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
                      ? `Group (${ev.teamSize.min}–${ev.teamSize.max})`
                      : "Solo / Group"}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectEvent(ev)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#FFD166]/60 bg-[#FFD166]/15 px-3.5 text-xs font-bold text-[#FFD166] transition-colors hover:bg-[#FFD166]/25"
              >
                <span>Details</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              {ev.rulebooks?.[0] ? (
                <a
                  href={ev.rulebooks[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 text-xs font-semibold text-[#CBD5E1] hover:border-[#00CFFF] hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>PDF</span>
                </a>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}
