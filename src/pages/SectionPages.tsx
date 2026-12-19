import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  BookOpen,
  Building2,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Drama,
  ExternalLink,
  FileCheck2,
  FileText,
  Flame,
  HelpCircle,
  Instagram,
  LayoutGrid,
  List,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Mic2,
  Music,
  Palette,
  Phone,
  Search,
  Sparkles,
  Star,
  Theater,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { YggdrasilExperience } from "@/components/events/YggdrasilExperience";
import { HighlightsCarousel } from "@/components/HighlightsCarousel";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { DEFAULT_ACCOMMODATION_CONFIG } from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { buildFeeShortLine, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { eventsData, type EventItem } from "@/data/events";
import { faqData } from "@/data/faq";
import { scheduleData } from "@/data/schedule";
import {
  CLUB_NAMES,
  DEFAULT_CLUB_REPRESENTATIVES,
  teamData,
  type ClubName,
} from "@/data/team";
import { visitData } from "@/data/visit";
import type { EventFilterPreset, PageRoute } from "@/types/navigation";

function CategoryIcon({ name }: { name: string }) {
  const cls = "h-5 w-5 text-[#C99A3E]";
  if (name === "music") return <Music className={cls} />;
  if (name === "drama") return <Theater className={cls} />;
  if (name === "palette") return <Palette className={cls} />;
  if (name === "book-open") return <BookOpen className={cls} />;
  return <Star className={cls} />;
}

const CLUB_META: Record<
  ClubName,
  { tagline: string; icon: "music" | "dance" | "drama" | "palette" | "camera" | "quiz" | "book" | "tamil" | "art" }
> = {
  Dance: { tagline: "Classical, folk & contemporary choreography", icon: "dance" },
  Music: { tagline: "Solo vocals, harmony ensembles & live instrumentals", icon: "music" },
  Drama: { tagline: "Monoact, street play & non-verbal mime storytelling", icon: "drama" },
  "Fine Arts": { tagline: "Face painting, wall art, paper couture & visual craft", icon: "palette" },
  "Visual Arts": { tagline: "Mirror art, symmetry & cinematic visual narratives", icon: "art" },
  Photons: { tagline: "Visual storytelling through photography & short-reel framing", icon: "camera" },
  English: { tagline: "Timed wordplay, puzzles & fast literary relay rounds", icon: "book" },
  Tamil: { tagline: "Ã Â®Â¤Ã Â®Â®Ã Â®Â¿Ã Â®Â´Ã Â¯Â Ã Â®Å¡Ã Â¯Å Ã Â®Â±Ã Â¯ÂÃ Â®ÂªÃ Â¯â€¹Ã Â®Â°Ã Â¯Â, Ã Â®â€¢Ã Â®ÂµÃ Â®Â¿Ã Â®ÂªÃ Â¯ÂÃ Â®ÂªÃ Â¯â€¹Ã Â®Â®Ã Â®Â¾, Ã Â®Â¨Ã Â®Â±Ã Â¯ÂÃ Â®Â±Ã Â®Â®Ã Â®Â¿Ã Â®Â´Ã Â¯Â & Ã Â®Â®Ã Â®Â°Ã Â®ÂªÃ Â¯Â Ã Â®ÂµÃ Â®Â¿Ã Â®Â³Ã Â¯Ë†Ã Â®Â¯Ã Â®Â¾Ã Â®Å¸Ã Â¯ÂÃ Â®Å¸Ã Â¯Â", icon: "tamil" },
  Quizzard: { tagline: "Multi-round lateral trivia, logic & audio-visual connect quizzes", icon: "quiz" },
};

function ClubIcon({ icon }: { icon: (typeof CLUB_META)[ClubName]["icon"] }) {
  const cls = "h-4 w-4 text-[#C99A3E]";
  if (icon === "music") return <Mic2 className={cls} />;
  if (icon === "dance") return <Flame className={cls} />;
  if (icon === "drama") return <Drama className={cls} />;
  if (icon === "palette" || icon === "art") return <Palette className={cls} />;
  if (icon === "camera") return <Camera className={cls} />;
  if (icon === "quiz") return <Trophy className={cls} />;
  if (icon === "book" || icon === "tamil") return <BookOpen className={cls} />;
  return <Sparkles className={cls} />;
}

function useCategoryCounts() {
  return useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of siteConfig.categories) map[c.slug] = 0;
    for (const ev of eventsData) map[ev.categorySlug] = (map[ev.categorySlug] ?? 0) + 1;
    return map;
  }, []);
}

export function PageFooter({
  participant,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const facultyCoords = teamData.filter((m) => m.group === "Faculty Coordinators");
  const studentCoords = teamData.filter((m) => m.group === "Students in Charge");

  return (
    <footer
      style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-color)" }}
      className="mt-16 w-full border-t px-4 pt-10 pb-24 sm:px-8 lg:px-12"
    >
      <div className="grid w-full gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white p-1">
              <img
                src={siteConfig.logos.tce}
                alt={siteConfig.college}
                className="h-full w-full object-contain"
              />
            </span>
            <img
              src={siteConfig.logos.tracesTriangle}
              alt={BRAND.name}
              className="h-8 w-8 object-contain"
            />
            <span className="font-display text-lg font-bold text-white">{BRAND.name}</span>
          </div>
          <p className="mt-3 text-xs font-semibold text-white">
            {siteConfig.college} (Since {siteConfig.since})
          </p>
          <p className="mt-0.5 text-xs italic text-[#94A3B8]">{siteConfig.motto}</p>
          <p className="mt-1 text-xs text-[#CBD5E1]">{siteConfig.presentedBy}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn-assemble inline-flex h-9 items-center rounded-lg px-4 text-xs font-semibold text-white"
            >
              Register Now
            </a>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#C99A3E]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span>{participant ? "My Home" : "Login"}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[#CBD5E1] md:col-span-3">
          <p className="font-bold tracking-wider text-white uppercase">Pages</p>
          <ul className="space-y-1.5">
            {(
              [
                ["Welcome", "home"],
                ["About & Highlights", "about"],
                ["Competitions (22)", "events"],
                ["9 Shristhi Clubs", "clubs"],
                ["2-Day Schedule", "schedule"],
                ["Campus Venues", "venues"],
                ["Registration & QR", "register"],
                ["Team & Stay", "team"],
                ["FAQs & Contact", "contact"],
              ] as const
            ).map(([label, target]) => (
              <li key={target}>
                <button
                  type="button"
                  onClick={() => onNavigatePage(target)}
                  className="hover:text-[#C99A3E] hover:underline"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 text-xs text-[#CBD5E1] md:col-span-4">
          <p className="font-bold tracking-wider text-white uppercase">Contact &amp; Coordinators</p>
          <a
            href={siteConfig.contact.enquiryPhone.tel}
            className="flex items-center gap-2 hover:text-[#C99A3E]"
          >
            <Phone className="h-3.5 w-3.5 text-[#C99A3E]" /> {siteConfig.contact.enquiryPhone.display}
          </a>
          <a
            href={`mailto:${siteConfig.contact.email}`}
            className="flex items-center gap-2 hover:text-[#C99A3E]"
          >
            <Mail className="h-3.5 w-3.5 text-[#60A5FA]" /> {siteConfig.contact.email}
          </a>
          <a
            href={siteConfig.contact.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:text-[#C99A3E]"
          >
            <Instagram className="h-3.5 w-3.5 text-[#C99A3E]" /> {siteConfig.contact.instagram.handle}
          </a>
          <p className="pt-1 text-[11px] text-[#94A3B8]">
            Student Coordinators: {studentCoords.map((s) => s.name).join(" Ã‚Â· ")}
          </p>
          <p className="text-[11px] text-[#94A3B8]">
            Faculty Coordinators: {facultyCoords.map((f) => f.name).join(" Ã‚Â· ")}
          </p>
        </div>
      </div>

      <p className="mt-8 border-t border-white/10 pt-5 text-center text-[11px] text-[#94A3B8]">
        Ã‚Â© 2027 {siteConfig.college} Ã‚Â· {siteConfig.presentedBy} ({BRAND.org}). All rights reserved.
      </p>
    </footer>
  );
}

/* =====================================================================
   ABOUT, HIGHLIGHTS, PROSHOWS & UN SDGs PAGE
   ===================================================================== */
export function AboutPage({
  participant,
  onNavigatePage,
  onOpenEventsWithFilter,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenEventsWithFilter: (preset: EventFilterPreset) => void;
  onOpenLogin: () => void;
}) {
  const countsByCategory = useCategoryCounts();

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="w-full space-y-10 px-4 sm:px-8 lg:px-12">
        <div className="hud-panel rounded-2xl p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
                About {BRAND.name}
              </p>
              <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
                Two Days of Culture, Stage, Art &amp; Literature
              </h1>
              <p className="text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Presented by {siteConfig.presentedBy} at {siteConfig.college} (Since{" "}
                {siteConfig.since}), {BRAND.name} brings together visiting college contingents across{" "}
                {siteConfig.categories.length} cultural clusters, {CLUB_NAMES.length} student clubs,
                and <strong className="text-white">{eventsData.length} competitions</strong> Ã¢â‚¬â€ all
                under one flat pass of {REGISTRATION_FEE_DISPLAY}.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:col-span-5">
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4 text-center">
                <p className="font-display text-2xl font-bold text-[#60A5FA]">{eventsData.length}</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Events</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4 text-center">
                <p className="font-display text-2xl font-bold text-[#C99A3E]">05</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Clusters</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4 text-center">
                <p className="font-display text-2xl font-bold text-white">Ã¢â€šÂ¹531</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Flat Pass</p>
              </div>
            </div>
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Festival Highlights
          </h2>
          <HighlightsCarousel
            categoryCounts={countsByCategory}
            onFilterCategory={(slug) => onOpenEventsWithFilter({ category: slug })}
            onNavigatePage={onNavigatePage}
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-12">
          <div className="hud-panel rounded-2xl p-6 lg:col-span-6">
            <p className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
              Main Stage Evenings &amp; Downloads
            </p>
            <h3 className="font-display mt-2 text-xl font-bold text-white">
              Proshows, Rulebooks &amp; Acknowledgements
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              {buildFeeShortLine(false)} Confirmed schedule highlights include{" "}
              <strong className="text-white">DJ / Concert</strong> (Day 1, 4:30 Ã¢â‚¬â€œ 7:30 PM, Main
              Stage) and the <strong className="text-white">Valedictory Ceremony</strong> (Day 2).
              Guest artist lineups await organiser approval.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigatePage("events")}
                className="glow-btn-assemble inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>All {eventsData.length} Rulebooks</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#C99A3E]"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>{participant ? "My Pass & Events" : "Participant Login"}</span>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-6">
            {siteConfig.sdgs.map((sdg) => (
              <div key={sdg.number} className="hud-panel flex flex-col justify-between rounded-xl p-4">
                <div>
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg font-display text-base font-bold text-white keep-white"
                    style={{ backgroundColor: sdg.color }}
                  >
                    {sdg.number}
                  </span>
                  <p className="mt-3 text-[11px] font-semibold text-[#94A3B8] uppercase">
                    SDG {sdg.number}
                  </p>
                  <h4 className="font-display mt-0.5 text-sm font-bold text-white">
                    {sdg.title}
                  </h4>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">{sdg.statement}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}

/* =====================================================================
   COMPETITIONS & CATEGORIES PAGE
   ===================================================================== */
export function EventsPage({
  preset,
  onClearPreset,
  participant,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  preset: EventFilterPreset;
  onClearPreset: () => void;
  participant: LoggedInParticipant | null;
  onSelectEvent: (ev: EventItem) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const countsByCategory = useCategoryCounts();
  const [selectedCategory, setSelectedCategory] = useState<string>(preset.category ?? "all");
  const [selectedClub, setSelectedClub] = useState<string>(preset.club ?? "all");
  const [selectedVenue, setSelectedVenue] = useState<string>(preset.venue ?? "all");
  const [selectedDay, setSelectedDay] = useState<"all" | 1 | 2>("all");
  const [selectedMode, setSelectedMode] = useState<"all" | "solo" | "team">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSlug, setActiveSlug] = useState<string>("");

  useEffect(() => {
    if (preset.category || preset.club || preset.venue) {
      setSelectedCategory(preset.category ?? "all");
      setSelectedClub(preset.club ?? "all");
      setSelectedVenue(preset.venue ?? "all");
      onClearPreset();
    }
  }, [preset, onClearPreset]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eventsData.filter((ev) => {
      if (selectedCategory !== "all" && ev.categorySlug !== selectedCategory) return false;
      if (selectedClub !== "all" && (ev.club ?? "").toLowerCase() !== selectedClub.toLowerCase()) {
        return false;
      }
      if (selectedVenue !== "all" && (ev.venue ?? "TCE Campus") !== selectedVenue) return false;
      if (selectedDay !== "all" && ev.day !== selectedDay) return false;
      if (selectedMode === "solo" && ev.mode === "team") return false;
      if (selectedMode === "team" && ev.mode === "solo") return false;
      if (q) {
        const hay = `${ev.title} ${ev.tagline} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, selectedClub, selectedVenue, selectedDay, selectedMode, searchQuery]);

  const activeIndex = useMemo(() => {
    const found = filteredEvents.findIndex((ev) => ev.slug === activeSlug);
    return found >= 0 ? found : 0;
  }, [filteredEvents, activeSlug]);

  const activeEvent = filteredEvents[activeIndex] ?? null;
  const activeCategory = activeEvent
    ? siteConfig.categories.find((c) => c.slug === activeEvent.categorySlug)
    : null;

  const goPrevEvent = () => {
    if (filteredEvents.length === 0) return;
    const nextIdx = (activeIndex - 1 + filteredEvents.length) % filteredEvents.length;
    setActiveSlug(filteredEvents[nextIdx]!.slug);
  };

  const goNextEvent = () => {
    if (filteredEvents.length === 0) return;
    const nextIdx = (activeIndex + 1) % filteredEvents.length;
    setActiveSlug(filteredEvents[nextIdx]!.slug);
  };

  const resetAllFilters = () => {
    setSelectedCategory("all");
    setSelectedClub("all");
    setSelectedVenue("all");
    setSelectedDay("all");
    setSelectedMode("all");
    setSearchQuery("");
  };

  return (
    <main className="thor-events pt-24 sm:pt-28">
      <div className="thor-events__backdrop" aria-hidden="true">
        <div className="thor-events__grid" />
        <div className="thor-events__halftone" />
        <div className="thor-events__orb-left" />
        <div className="thor-events__orb-right" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-8 lg:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="thor-events__kicker">
              <span className="thor-events__diamond" aria-hidden="true" />
              <span>Interactive Archive // {eventsData.length} Competitions</span>
            </p>
            <h1 className="font-display thor-events__title mt-1.5 text-3xl sm:text-5xl">
              Competitions{" "}
              <span
                style={{ color: "var(--ev-secondary)" }}
                className="font-mono-hud text-2xl font-bold sm:text-3xl"
              >
                ({filteredEvents.length})
              </span>
            </h1>
          </div>

          <div className="relative w-full lg:w-[340px]">
            <Search
              style={{ color: "var(--ev-text-muted)" }}
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event, club, venue..."
              aria-label="Search competitions"
              className="thor-events__search"
            />
          </div>
        </header>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="thor-events__tabs" role="tablist" aria-label="Competition clusters">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              onClick={() => {
                setSelectedCategory("all");
                setSelectedClub("all");
                setSelectedVenue("all");
              }}
              className={`thor-events__tab cursor-pointer ${
                selectedCategory === "all" ? "thor-events__tab--active" : ""
              }`}
            >
              All ({eventsData.length})
            </button>
            {siteConfig.categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(active ? "all" : cat.slug);
                    setSelectedClub("all");
                    setSelectedVenue("all");
                  }}
                  className={`thor-events__tab cursor-pointer ${
                    active ? "thor-events__tab--active" : ""
                  }`}
                >
                  {cat.shortName} ({countsByCategory[cat.slug] ?? 0})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", 1, 2] as const).map((day) => (
              <button
                key={String(day)}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`thor-events__chip cursor-pointer ${
                  selectedDay === day ? "thor-events__chip--active-day" : ""
                }`}
              >
                {day === "all" ? "All Days" : `Day ${day}`}
              </button>
            ))}
            {(["all", "solo", "team"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSelectedMode(mode)}
                className={`thor-events__chip cursor-pointer ${
                  selectedMode === mode ? "thor-events__chip--active-mode" : ""
                }`}
              >
                {mode === "all" ? "All" : mode === "solo" ? "Solo" : "Group"}
              </button>
            ))}
            {selectedClub !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedClub("all")}
                className="thor-events__chip cursor-pointer"
                style={{ borderColor: "var(--ev-primary)", color: "var(--ev-primary)" }}
              >
                <span>{selectedClub}</span>
                <X className="h-3 w-3" />
              </button>
            ) : null}
            {selectedVenue !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedVenue("all")}
                className="thor-events__chip cursor-pointer"
                style={{ borderColor: "var(--ev-secondary)", color: "var(--ev-secondary)" }}
              >
                <span>{selectedVenue}</span>
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        </div>

        {!activeEvent ? (
          <div
            style={{ backgroundColor: "var(--ev-surface)", borderColor: "var(--ev-border)" }}
            className="border p-12 text-center"
          >
            <p className="thor-events__kicker justify-center">No Matches</p>
            <h2 className="font-display mt-2 text-xl font-bold">
              No competitions found for these filters
            </h2>
            <p style={{ color: "var(--ev-text-muted)" }} className="mt-1 text-xs">
              Try clearing your search term or switching back to all realms.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="thor-stage__btn-primary mt-5 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="thor-archive">
            <aside aria-label="Event selector" className="thor-archive__rail order-2 lg:order-1">
              {filteredEvents.map((ev, idx) => {
                const isSelected = ev.slug === activeEvent.slug;
                return (
                  <button
                    key={ev.slug}
                    type="button"
                    onClick={() => setActiveSlug(ev.slug)}
                    onMouseEnter={() => setActiveSlug(ev.slug)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`thor-archive__item cursor-pointer ${
                      isSelected ? "thor-archive__item--active" : ""
                    }`}
                  >
                    <span className="thor-archive__item-num">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate text-sm font-bold">{ev.title}</p>
                      <p
                        style={{ color: "var(--ev-text-muted)" }}
                        className="mt-0.5 truncate font-mono-hud text-[10px] uppercase"
                      >
                        Day {ev.day} · {ev.venue ?? "TCE Campus"}
                      </p>
                    </div>
                    <ArrowUpRight
                      style={{
                        color: isSelected ? "var(--ev-primary)" : "var(--ev-text-muted)",
                        opacity: isSelected ? 1 : 0.45,
                      }}
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </aside>

            <section
              aria-label={`Spotlight: ${activeEvent.title}`}
              className="thor-stage order-1 lg:order-2"
            >
              <span className="thor-stage__watermark" aria-hidden="true">
                {String(activeIndex + 1).padStart(2, "0")}
              </span>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="thor-stage__tag">
                    {activeCategory?.sectorCode ?? "SEC"} · {activeCategory?.shortName ?? "Event"}
                  </span>
                  {activeEvent.club ? (
                    <span
                      style={{ color: "var(--ev-text-muted)" }}
                      className="font-mono-hud text-[11px] font-semibold uppercase"
                    >
                      {activeEvent.club} Club
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    style={{ color: "var(--ev-text-muted)" }}
                    className="mr-1 font-mono-hud text-xs font-bold"
                  >
                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                    {String(filteredEvents.length).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={goPrevEvent}
                    aria-label="Previous event"
                    className="thor-stage__nav-btn cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNextEvent}
                    aria-label="Next event"
                    className="thor-stage__nav-btn cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="relative z-10 mt-6">
                <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                  {activeEvent.title}
                </h2>
                <p
                  style={{ color: "var(--ev-text-secondary)" }}
                  className="mt-3 max-w-2xl text-sm leading-relaxed sm:text-base"
                >
                  {activeEvent.description || activeEvent.tagline}
                </p>
              </div>

              <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="thor-stage__stat">
                  <p className="thor-stage__stat-label">Schedule</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                    <Calendar
                      style={{ color: "var(--ev-secondary)" }}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span>
                      Day {activeEvent.day} · {activeEvent.timeDisplay ?? "TBA"}
                    </span>
                  </p>
                </div>
                <div className="thor-stage__stat">
                  <p className="thor-stage__stat-label">Venue</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                    <MapPin
                      style={{ color: "var(--ev-primary)" }}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span className="truncate">{activeEvent.venue ?? "TCE Campus"}</span>
                  </p>
                </div>
                <div className="thor-stage__stat">
                  <p className="thor-stage__stat-label">Format</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                    {activeEvent.mode === "solo" ? (
                      <User
                        style={{ color: "var(--ev-secondary)" }}
                        className="h-3.5 w-3.5 shrink-0"
                      />
                    ) : (
                      <Users
                        style={{ color: "var(--ev-secondary)" }}
                        className="h-3.5 w-3.5 shrink-0"
                      />
                    )}
                    <span>
                      {activeEvent.mode === "solo"
                        ? "Solo"
                        : `${activeEvent.teamSize.min}–${activeEvent.teamSize.max} Members`}
                    </span>
                  </p>
                </div>
                <div className="thor-stage__stat">
                  <p className="thor-stage__stat-label">Duration</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                    <Clock
                      style={{ color: "var(--ev-primary)" }}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span className="truncate">{activeEvent.duration ?? "See PDF"}</span>
                  </p>
                </div>
              </div>

              {activeEvent.rules.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-6 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Quick Rules Brief
                  </p>
                  <ul
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-3 space-y-2 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.rules.slice(0, 3).map((rule, rIdx) => (
                      <li key={rIdx} className="flex gap-2.5">
                        <span
                          style={{ color: "var(--ev-secondary)" }}
                          className="font-mono-hud text-xs font-bold"
                        >
                          0{rIdx + 1}
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                  {activeEvent.rules.length > 3 ? (
                    <p
                      style={{ color: "var(--ev-text-muted)" }}
                      className="mt-2 font-mono-hud text-[11px]"
                    >
                      + {activeEvent.rules.length - 3} more rules inside full dossier
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div
                style={{ borderColor: "var(--ev-border)" }}
                className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectEvent(activeEvent)}
                    className="thor-stage__btn-primary cursor-pointer"
                  >
                    <span>Full Dossier &amp; Rules</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {activeEvent.rulebooks?.[0] ? (
                    <a
                      href={activeEvent.rulebooks[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="thor-stage__btn-secondary"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rulebook PDF</span>
                    </a>
                  ) : null}
                </div>

                {activeEvent.coordinators[0] ? (
                  <div className="flex items-center gap-2.5">
                    {activeEvent.coordinators[0].photoUrl ? (
                      <img
                        src={activeEvent.coordinators[0].photoUrl}
                        alt={activeEvent.coordinators[0].name}
                        className="h-9 w-9 rounded-full border object-cover"
                        style={{ borderColor: "var(--ev-primary)" }}
                      />
                    ) : (
                      <span
                        style={{
                          borderColor: "var(--ev-primary)",
                          color: "var(--ev-primary)",
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border font-mono-hud text-xs font-bold"
                      >
                        {activeEvent.coordinators[0].name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="leading-tight">
                      <p className="text-xs font-bold">{activeEvent.coordinators[0].name}</p>
                      <p
                        style={{ color: "var(--ev-text-muted)" }}
                        className="font-mono-hud text-[10px] uppercase"
                      >
                        Lead Coordinator
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          </div>
        )}
      </div>

      <div className="relative z-10">
        <PageFooter
          participant={participant}
          onNavigatePage={onNavigatePage}
          onOpenLogin={onOpenLogin}
        />
      </div>
    </main>
  );
}

/* =====================================================================
   9 SHRISTHI CLUBS PAGE — YGGDRASIL WORLD TREE EXPERIENCE
   ===================================================================== */
export function ClubsPage({
  participant,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onSelectEvent?: (ev: EventItem) => void;
  onOpenEventsWithFilter: (preset: EventFilterPreset) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedClub, setSelectedClub] = useState<string>("all");
  const [selectedVenue, setSelectedVenue] = useState<string>("all");
  const [selectedDay, setSelectedDay] = useState<"all" | 1 | 2>("all");
  const [selectedMode, setSelectedMode] = useState<"all" | "solo" | "team">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eventsData.filter((ev) => {
      if (selectedCategory !== "all" && ev.categorySlug !== selectedCategory) return false;
      if (selectedClub !== "all" && (ev.club ?? "").toLowerCase() !== selectedClub.toLowerCase()) {
        return false;
      }
      if (selectedVenue !== "all" && (ev.venue ?? "TCE Campus") !== selectedVenue) return false;
      if (selectedDay !== "all" && ev.day !== selectedDay) return false;
      if (selectedMode === "solo" && ev.mode === "team") return false;
      if (selectedMode === "team" && ev.mode === "solo") return false;
      if (q) {
        const hay = `${ev.title} ${ev.tagline} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, selectedClub, selectedVenue, selectedDay, selectedMode, searchQuery]);

  const resetAllFilters = () => {
    setSelectedCategory("all");
    setSelectedClub("all");
    setSelectedVenue("all");
    setSelectedDay("all");
    setSelectedMode("all");
    setSearchQuery("");
  };

  return (
    <main className="w-full bg-[#070311]">
      <YggdrasilExperience
        allEvents={eventsData}
        filteredEvents={filteredEvents}
        selectedCategory={selectedCategory}
        selectedClub={selectedClub}
        selectedVenue={selectedVenue}
        selectedDay={selectedDay}
        selectedMode={selectedMode}
        searchQuery={searchQuery}
        onSelectCategory={setSelectedCategory}
        onSelectClub={setSelectedClub}
        onClearClub={() => setSelectedClub("all")}
        onClearVenue={() => setSelectedVenue("all")}
        onSelectDay={setSelectedDay}
        onSelectMode={setSelectedMode}
        onChangeSearch={setSearchQuery}
        onResetFilters={resetAllFilters}
        onSelectEvent={(ev) => onSelectEvent?.(ev)}
      />

      <div className="relative z-10 bg-[#070311]">
        <PageFooter
          participant={participant}
          onNavigatePage={onNavigatePage}
          onOpenLogin={onOpenLogin}
        />
      </div>
    </main>
  );
}
/* =====================================================================
   2-DAY SCHEDULE PAGE
   ===================================================================== */
export function SchedulePage({
  participant,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onSelectEvent: (ev: EventItem) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [timelineDay, setTimelineDay] = useState<1 | 2>(1);
  const timelineSlots = useMemo(
    () => scheduleData.filter((slot) => slot.day === timelineDay),
    [timelineDay]
  );

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="w-full space-y-6 px-4 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
              Time Zone: IST (Asia/Kolkata)
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold text-white sm:text-4xl">
              2-Day Event Schedule
            </h1>
          </div>
          <div className="flex gap-2">
            {([1, 2] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTimelineDay(d)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                  timelineDay === d
                    ? "bg-[#9E1B32] text-white"
                    : "border border-white/15 bg-white/5 text-[#CBD5E1] hover:text-white"
                }`}
              >
                Day {d} Ã‚Â· {d === 1 ? "23 Jan 2027" : "24 Jan 2027"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {timelineSlots.map((slot) => {
            const linkedEvent = slot.eventSlug
              ? eventsData.find((e) => e.slug === slot.eventSlug)
              : null;
            return (
              <div
                key={slot.id}
                className={`hud-panel rounded-xl p-4 ${slot.highlight ? "hud-panel-gold" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-hud text-xs font-semibold text-[#60A5FA]">
                    {slot.timeDisplay}
                  </span>
                  {slot.club ? (
                    <span className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#CBD5E1]">
                      {slot.club}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display mt-2 text-sm font-bold text-white">{slot.title}</h2>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#C99A3E]" />
                    {slot.venue ?? "TCE Campus"}
                  </span>
                  {linkedEvent ? (
                    <button
                      type="button"
                      onClick={() => onSelectEvent(linkedEvent)}
                      className="text-xs font-semibold text-[#C99A3E] hover:underline"
                    >
                      Details Ã¢â€ â€™
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}

/* =====================================================================
   CAMPUS VENUES, LEADERBOARD & COLLEGES PAGE
   ===================================================================== */
export function VenuesPage({
  participant,
  onOpenEventsWithFilter,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onOpenEventsWithFilter: (preset: EventFilterPreset) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const venuesList = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const ev of eventsData) {
      const venue = ev.venue ?? "TCE Campus";
      const list = map.get(venue) ?? [];
      list.push(ev);
      map.set(venue, list);
    }
    return Array.from(map.entries())
      .map(([name, events]) => ({ name, events }))
      .sort((a, b) => b.events.length - a.events.length || a.name.localeCompare(b.name));
  }, []);

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="w-full space-y-8 px-4 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#60A5FA] uppercase">
              Venue Directory Ã‚Â· {siteConfig.venue}
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold text-white sm:text-4xl">
              Campus Venues
            </h1>
          </div>
          <a
            href={visitData.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#C99A3E]"
          >
            <Compass className="h-4 w-4 text-[#60A5FA]" />
            <span>Google Maps Directions</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {venuesList.map((v) => (
            <button
              key={v.name}
              type="button"
              onClick={() => onOpenEventsWithFilter({ venue: v.name })}
              className="hud-panel flex h-full flex-col justify-between rounded-xl p-4 text-left hover:border-[#C99A3E]/55"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <MapPin className="h-4 w-4 text-[#C99A3E]" />
                  <span className="text-[11px] font-medium text-[#94A3B8]">
                    {v.events.length} {v.events.length === 1 ? "Event" : "Events"}
                  </span>
                </div>
                <h2 className="font-display mt-2.5 text-sm font-bold text-white">{v.name}</h2>
              </div>
              <p className="mt-2.5 line-clamp-2 border-t border-white/10 pt-2 text-[11px] text-[#94A3B8]">
                {v.events.map((e) => e.title).join(" Ã‚Â· ")}
              </p>
            </button>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="hud-panel flex items-start gap-4 rounded-xl p-6">
            <Trophy className="mt-0.5 h-6 w-6 shrink-0 text-[#C99A3E]" />
            <div>
              <p className="text-[11px] font-semibold text-[#C99A3E] uppercase">
                Awaiting Competition Days ({siteConfig.dates.displayShort})
              </p>
              <h3 className="font-display mt-1 text-lg font-bold text-white">
                Overall Championship Leaderboard
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Live intercollegiate trophy standings update on festival days once official judge
                results are verified and published.
              </p>
            </div>
          </div>

          <div className="hud-panel flex items-start gap-4 rounded-xl p-6">
            <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-[#60A5FA]" />
            <div>
              <p className="text-[11px] font-semibold text-[#60A5FA] uppercase">
                Intercollegiate Contingents
              </p>
              <h3 className="font-display mt-1 text-lg font-bold text-white">
                Participating Colleges
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Visiting college contingents are published as institutional registrations are
                verified. Contact the helpline desk to add an unlisted college.
              </p>
            </div>
          </div>
        </div>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}

/* =====================================================================
   REGISTRATION & QR PAGE
   ===================================================================== */
export function RegisterPage({
  participant,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(siteConfig.urls.qrRegistration, {
      errorCorrectionLevel: "Q",
      margin: 2,
      width: 240,
      color: { dark: "#0B1120", light: "#FFFFFF" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="w-full px-4 sm:px-8 lg:px-12">
        <div className="hud-panel hud-panel-gold grid gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <p className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
              Official Registration
            </p>
            <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
              Register for {BRAND.name}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              One flat fee of <strong className="text-[#C99A3E]">{REGISTRATION_FEE_DISPLAY}</strong>{" "}
              grants access across all {eventsData.length} competitions (subject to schedule &amp;
              rulebook eligibility). Complete the official Google Form before{" "}
              <strong className="text-white">{siteConfig.registrationDeadline.display}</strong>, then
              sign in using your Participant ID and Date of Birth / Mobile Number.
            </p>
            <ul className="space-y-2 text-sm text-[#CBD5E1]">
              <li>1. Click Ã¢â‚¬Å“Open Registration FormÃ¢â‚¬Â below (opens in a new tab).</li>
              <li>2. Select your events and submit your details and payment verification.</li>
              <li>3. Once issued your Participant ID, log in via Participant Login to view your pass.</li>
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={siteConfig.urls.registration}
                target="_blank"
                rel="noopener noreferrer"
                className="glow-btn-assemble inline-flex h-11 items-center gap-2 rounded-lg px-7 text-sm font-semibold text-white"
              >
                <span>Open Registration Form</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 text-sm font-semibold text-white hover:border-[#C99A3E]"
              >
                <LogIn className="h-4 w-4 text-[#60A5FA]" />
                <span>{participant ? "View My Pass" : "Participant Login"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-white/15 bg-white p-6 text-center text-[#0B1120] lg:col-span-4">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Scan to register for TRACESÃ¢â‚¬â„¢27"
                className="h-44 w-44 object-contain"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center font-mono-hud text-xs">
                QR CODE
              </div>
            )}
            <p className="mt-3 text-xs font-bold tracking-wider uppercase">Scan to Register</p>
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 text-xs font-semibold text-[#9E1B32] underline"
            >
              Direct Registration Link
            </a>
          </div>
        </div>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}

/* =====================================================================
   ORGANISING TEAM & ACCOMMODATION PAGE
   ===================================================================== */
export function TeamStayPage({
  participant,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const facultyCoords = teamData.filter((m) => m.group === "Faculty Coordinators");
  const studentCoords = teamData.filter((m) => m.group === "Students in Charge");

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="grid w-full gap-6 px-4 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#C99A3E]" />
            <h1 className="font-display text-2xl font-bold text-white">Organising Team</h1>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {studentCoords.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#080B12]/70 p-4"
              >
                {m.photoUrl ? (
                  <img
                    src={m.photoUrl}
                    alt={m.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs font-bold text-[#C99A3E]">
                    {m.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-semibold text-[#C99A3E]">Student Coordinator</p>
                  <p className="text-sm font-bold text-white">{m.name}</p>
                  <p className="text-[11px] text-[#94A3B8]">{BRAND.orgHostShort}</p>
                </div>
              </div>
            ))}
            {facultyCoords.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#080B12]/70 p-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs font-bold text-[#60A5FA]">
                  FC
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#60A5FA]">Faculty Coordinator</p>
                  <p className="text-sm font-bold text-white">{f.name}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="mb-3 text-xs font-bold tracking-wider text-[#94A3B8] uppercase">
              9 Shristhi Club Representatives
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {DEFAULT_CLUB_REPRESENTATIVES.map((rep) => (
                <div
                  key={rep.club}
                  className="rounded-lg border border-white/10 bg-[#080B12]/70 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#C99A3E]">{rep.club}</span>
                    <span className="text-[10px] text-[#94A3B8]">TBA</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-white">{rep.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-5">
          <div className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-[#C99A3E]" />
            <h2 className="font-display text-2xl font-bold text-white">
              Accommodation &amp; Stay
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
            Outstation participants may contact the Accommodation Coordinator directly with their
            College Name, confirmed {BRAND.name} Registration ID, and travel dates.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-2.5">
              <p className="text-[10px] text-[#94A3B8] uppercase">Availability</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {DEFAULT_ACCOMMODATION_CONFIG.availabilityStatus ?? "TBA"}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-2.5">
              <p className="text-[10px] text-[#94A3B8] uppercase">Fees</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {DEFAULT_ACCOMMODATION_CONFIG.feeNote ?? "TBA"}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#080B12]/70 p-2.5">
              <p className="text-[10px] text-[#94A3B8] uppercase">Check-In</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {DEFAULT_ACCOMMODATION_CONFIG.checkinTimings ?? "TBA"}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-[#080B12]/70 p-4">
            <p className="text-[11px] font-medium text-[#94A3B8]">Accommodation Coordinator</p>
            <p className="font-display mt-1 text-base font-bold text-white">
              {DEFAULT_ACCOMMODATION_CONFIG.coordinatorName}
            </p>
            <p className="font-mono-hud text-sm font-semibold text-[#C99A3E]">
              {DEFAULT_ACCOMMODATION_CONFIG.phoneDisplay}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={DEFAULT_ACCOMMODATION_CONFIG.phoneTel}
                className="glow-btn-assemble inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white"
              >
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
              <a
                href={DEFAULT_ACCOMMODATION_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2DD4BF]/50 bg-[#2DD4BF]/10 px-4 text-xs font-semibold text-[#2DD4BF]"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={visitData.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white"
              >
                <Compass className="h-3.5 w-3.5" /> Map
              </a>
            </div>
          </div>

          <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
            {DEFAULT_ACCOMMODATION_CONFIG.instructions.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#C99A3E]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}

/* =====================================================================
   FAQs & CONTACT PAGE
   ===================================================================== */
export function ContactPage({
  participant,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqData[0]?.id ?? null);
  const [copiedContact, setCopiedContact] = useState<"phone" | "email" | null>(null);

  const handleCopy = async (value: string, field: "phone" | "email") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(field);
      window.setTimeout(() => setCopiedContact(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <main className="min-h-screen w-full pt-24 sm:pt-32">
      <div className="grid w-full gap-6 px-4 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#C99A3E]" />
            <h1 className="font-display text-2xl font-bold text-white">
              Frequently Asked Questions
            </h1>
          </div>
          <div className="mt-5 divide-y divide-white/10">
            {faqData.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-white">{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#94A3B8] ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen ? (
                    <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                      {item.answer}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-5">
          <p className="text-xs font-bold tracking-wider text-[#C99A3E] uppercase">
            Official Helpline &amp; Contact Desk
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white">
            Reach the {siteConfig.name} Organisers
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
            Questions on registration, approved colleges, rulebooks, or campus arrival? Reach us
            directly or open the Help Desk chat icon at the bottom-right corner.
          </p>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080B12]/70 px-3.5 py-2.5">
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="flex items-center gap-2 font-mono-hud font-semibold text-[#C99A3E] hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>{siteConfig.contact.enquiryPhone.display}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.enquiryPhone.display, "phone")}
                aria-label="Copy helpline phone number"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-[#CBD5E1] hover:border-[#C99A3E]"
              >
                {copiedContact === "phone" ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080B12]/70 px-3.5 py-2.5">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="flex min-w-0 items-center gap-2 text-[#CBD5E1] hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                <span className="truncate">{siteConfig.contact.email}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.email, "email")}
                aria-label="Copy official email"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/15 text-[#CBD5E1] hover:border-[#60A5FA]"
              >
                {copiedContact === "email" ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <a
              href={siteConfig.contact.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#080B12]/70 px-3.5 py-2.5 text-[#CBD5E1] hover:border-[#C99A3E] hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Instagram className="h-4 w-4 shrink-0 text-[#C99A3E]" />
                <span className="font-semibold">{siteConfig.contact.instagram.handle}</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#94A3B8]" />
            </a>
          </div>
        </div>
      </div>
      <PageFooter participant={participant} onNavigatePage={onNavigatePage} onOpenLogin={onOpenLogin} />
    </main>
  );
}
