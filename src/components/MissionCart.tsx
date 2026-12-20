import { useEffect, useState } from "react";
import { ArrowRight, Clock, MapPin, ShoppingBag, Trash2, X } from "lucide-react";
import type { EventItem } from "@/data/events";
import { formatTimeRange, getSortedMissions } from "@/lib/missionSchedule";
import type { PageRoute } from "@/types/navigation";

export function MissionCart({
  selectedSlugs,
  onRemoveMission,
  onSelectEvent,
  onNavigatePage,
}: {
  selectedSlugs: string[];
  onRemoveMission: (slug: string) => void;
  onSelectEvent: (ev: EventItem) => void;
  onNavigatePage: (page: PageRoute) => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const missions = getSortedMissions(selectedSlugs);
  const day1Count = missions.filter((m) => m.day === 1).length;
  const day2Count = missions.filter((m) => m.day === 2).length;

  return (
    <>
      {/* Floating Mission Cart Medallion — sits right before the bottom-right chatbot icon */}
      <div className="fixed right-[5.25rem] bottom-5 z-40">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={`Open selected missions cart (${missions.length} selected)`}
          aria-expanded={open}
          className="gow-medallion relative flex h-12 w-12 items-center justify-center rounded-full border border-[#D4B074]/55 text-[#BFF0D5] hover:border-[#6EE7B7] sm:h-14 sm:w-14"
        >
          <ShoppingBag className="h-5 w-5 sm:h-5.5 sm:w-5.5" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#071011] bg-[#0F6B56] px-1 font-mono-hud text-[10px] font-bold text-[#F5EFE3]"
          >
            {missions.length}
          </span>
        </button>
      </div>

      {/* Selected Missions Card Drawer */}
      {open ? (
        <div
          role="dialog"
          aria-label="Selected missions cart"
          className="hud-panel fixed inset-x-3 bottom-20 z-50 flex max-h-[70dvh] flex-col overflow-hidden rounded-2xl border border-[#D4B074]/35 shadow-2xl sm:inset-x-auto sm:right-[5.25rem] sm:bottom-22 sm:w-[360px]"
        >
          <div
            aria-hidden="true"
            style={{
              backgroundImage: "linear-gradient(90deg, #0b4f40 0%, #6ee7b7 48%, #d4b074 100%)",
            }}
            className="h-[3px] w-full"
          />

          <div className="flex items-center justify-between border-b border-[#A1D0B5]/20 px-4 py-3.5">
            <div>
              <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                Mission Cart
              </p>
              <h2 className="font-display text-base font-bold text-white">
                Selected Missions ({missions.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close mission cart"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#A1D0B5]/20 bg-white/5 text-[#CFD9D2] hover:border-[#6EE7B7] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-[#A1D0B5]/15 bg-[#071011]/70 px-4 py-2 font-mono-hud text-[10px] font-semibold text-[#A1D0B5] uppercase">
            <span>Day 1: {day1Count}</span>
            <span>Day 2: {day2Count}</span>
            <span className="text-[#6EE7B7]">No Time Clashes</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {missions.length === 0 ? (
              <div className="rounded-xl border border-[#A1D0B5]/20 bg-[#071011]/60 p-5 text-center">
                <p className="text-xs leading-relaxed text-[#CFD9D2]">
                  No missions selected yet. Open the <strong>Missions</strong> tab to add the events
                  you plan to attend.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigatePage("events");
                  }}
                  className="glow-btn-assemble mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
                >
                  <span>Browse Missions</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {missions.map((ev) => (
                  <li
                    key={ev.slug}
                    className="rounded-xl border border-[#A1D0B5]/22 bg-[#071011]/80 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onSelectEvent(ev);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="font-mono-hud text-[10px] font-bold text-[#D4B074] uppercase">
                          Day {ev.day} · {ev.mode === "solo" ? "Solo" : "Team"}
                        </span>
                        <p className="truncate font-display text-sm font-bold text-white hover:text-[#6EE7B7]">
                          {ev.title}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#CFD9D2]">
                          <Clock className="h-3 w-3 shrink-0 text-[#6EE7B7]" />
                          <span className="truncate">{formatTimeRange(ev)}</span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8FA39A]">
                          <MapPin className="h-3 w-3 shrink-0 text-[#D4B074]" />
                          <span className="truncate">{ev.venue ?? "TCE Campus"}</span>
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMission(ev.slug)}
                        aria-label={`Remove ${ev.title}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 text-[#8FA39A] hover:border-amber-400/60 hover:text-amber-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex gap-2 border-t border-[#A1D0B5]/20 bg-[#071011]/80 p-3">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigatePage("events");
              }}
              className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-[#A1D0B5]/28 bg-white/5 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
            >
              Add Missions
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigatePage("dashboard");
              }}
              className="glow-btn-assemble inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg text-xs font-semibold"
            >
              <span>My Pass</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
