import { Calendar, MapPin, Mic2, Sparkles, Star } from "lucide-react";
import { eventsData } from "@/data/events";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { PageRoute } from "@/types/navigation";

interface SpecialGuestSlot {
  title: string;
  role: string;
  day: string;
  venue: string;
  description: string;
  status: string;
}

const SPECIAL_SLOTS: SpecialGuestSlot[] = [
  {
    title: "Chief Guest & Inaugural Keynote",
    role: "Inauguration Ceremony",
    day: "Day 1 · Morning",
    venue: "KS Auditorium",
    description:
      `Distinguished guest address marking the ceremonial opening of ${BRAND.name} at ${siteConfig.venue}.`,
    status: "Revealing Soon",
  },
  {
    title: "Celebrity Guest & Special Performance",
    role: "Star Pro-Show Appearance",
    day: "Day 1 · Evening",
    venue: "Open Auditorium",
    description:
      "Headline artist and live stage showcase bringing high-energy music and festival spectacle to the main arena.",
    status: "Lineup Locked · Reveal Soon",
  },
  {
    title: "Celebrity Jury & Finale Guest",
    role: "Valedictory & Grand Finale",
    day: "Day 2 · Evening",
    venue: "Open Auditorium",
    description:
      "Special guest appearance for the flagship finale rounds and the Overall Championship Trophy presentation.",
    status: "Revealing Soon",
  },
];

export function SpecialAppearancePage({
  onNavigatePage,
}: {
  onNavigatePage: (page: PageRoute) => void;
}) {
  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-8">
        {/* Hero Banner */}
        <section className="hud-panel hud-panel-gold rounded-2xl p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B074]/55 bg-[#0f6b56]/20 text-[#FFD166]">
            <Star className="h-7 w-7" />
          </div>
          <p className="mt-4 font-mono-hud text-[11px] font-bold tracking-[0.22em] text-[#6EE7B7] uppercase">
            {BRAND.name} · {siteConfig.dates.displayShort}
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-[#F2ECE1] sm:text-4xl">
            Special Appearances
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#CFD9D2]">
            Exclusive celebrity guests, special stage performances, and distinguished jury appearances joining{" "}
            {BRAND.name} at {siteConfig.venueFull}. Official reveals dropping soon.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4B074]/45 bg-[#071011]/80 px-4 py-1.5 font-mono-hud text-xs font-semibold text-[#FFD166]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Official Guest Reveals Coming Soon</span>
          </div>
        </section>

        {/* Guest & Pro-Show Slots */}
        <section className="grid gap-5 md:grid-cols-3">
          {SPECIAL_SLOTS.map((slot) => (
            <article
              key={slot.title}
              className="hud-panel flex flex-col justify-between rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#6EE7B7]/40 bg-[#0f6b56]/25 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold text-[#BFF0D5] uppercase">
                    <Mic2 className="h-3 w-3" />
                    <span>{slot.role}</span>
                  </span>
                </div>

                <h2 className="font-display mt-4 text-xl font-bold text-[#F2ECE1]">
                  {slot.title}
                </h2>

                <p className="mt-2.5 text-xs leading-relaxed text-[#CFD9D2]">
                  {slot.description}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-[#B4A999]">
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  <span>{slot.day}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#D4B074]" />
                  <span>{slot.venue}</span>
                </p>
                <p className="pt-1 font-mono-hud text-[10.5px] font-bold text-[#FFD166] uppercase">
                  {slot.status}
                </p>
              </div>
            </article>
          ))}
        </section>

        {/* Quick Navigation */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigatePage("schedule")}
            className="glow-btn-assemble inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-5 text-xs font-semibold uppercase"
          >
            <span>View 2-Day Schedule</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage("events")}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#D4B074]/45 bg-[#071011]/85 px-5 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
          >
            <span>Explore All {eventsData.length} Missions</span>
          </button>
        </div>
      </div>
    </main>
  );
}
