import type { ReactNode } from "react";
import type { EventItem } from "@/data/events";

export function MissionDayGrid({ missions, className, children }: {
  missions: EventItem[];
  className: string;
  children: (event: EventItem) => ReactNode;
}) {
  return (
    <div className="space-y-6">
      {([1, 2] as const).map(day => {
        const entries = missions.filter(event => event.day === day);
        if (!entries.length) return null;
        return (
          <section key={day} aria-label={`Day ${day}`}>
            <h3 className="mb-4 flex items-center gap-3 font-display text-sm font-bold text-[#F1D38D]">
              Day {day}
              <span className="h-px flex-1 bg-[#D4B074]/25" />
            </h3>
            <div className={className}>{entries.map(children)}</div>
          </section>
        );
      })}
    </div>
  );
}
