import { useEffect, useMemo, useRef, useState } from "react";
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
  Copy,
  Drama,
  ExternalLink,
  FileCheck2,
  FileText,
  Flame,
  HelpCircle,
  Instagram,
  Lock,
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
import { CleanTeamCard } from "@/components/team/CleanTeamCard";
import { YggdrasilExperience } from "@/components/events/YggdrasilExperience";
import { HeimdallHeroPortal } from "@/components/venues/HeimdallHeroPortal";
import { HeimdallVision } from "@/components/venues/HeimdallVision";
import type { TeamRecord } from "@/lib/teamDb";
import { HighlightsCarousel } from "@/components/HighlightsCarousel";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { DEFAULT_ACCOMMODATION_CONFIG } from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { buildFeeShortLine, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { eventsData, type EventItem } from "@/data/events";
import { compareMissionTimes, findClashingMission, formatTimeRange } from "@/lib/missionSchedule";
import { faqData } from "@/data/faq";
import { scheduleData } from "@/data/schedule";
import {
  CLUB_NAMES,
  DEFAULT_CLUB_REPRESENTATIVES,
  teamData,
  type ClubName,
} from "@/data/team";
import type { EventFilterPreset, PageRoute } from "@/types/navigation";

function CategoryIcon({ name }: { name: string }) {
  const cls = "h-5 w-5 text-[#6EE7B7]";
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
  Music: { tagline: "Solo vocals & harmony ensembles", icon: "music" },
  Drama: { tagline: "Monoact, street play & non-verbal mime storytelling", icon: "drama" },
  "Fine Arts": { tagline: "Face painting, wall art, paper couture & visual craft", icon: "palette" },
  "Visual Arts": { tagline: "Mirror art, symmetry & cinematic visual narratives", icon: "art" },
  Photons: { tagline: "Visual storytelling through photography & short-reel framing", icon: "camera" },
  English: { tagline: "Timed wordplay, puzzles & fast literary relay rounds", icon: "book" },
  Tamil: { tagline: "தமிழ் சொற்போர், கவிப்போமா, நற்றமிழ் & மரபு விளையாட்டு", icon: "tamil" },
  Quizzard: { tagline: "Multi-round lateral trivia, logic & audio-visual connect quizzes", icon: "quiz" },
};

function ClubIcon({ icon }: { icon: (typeof CLUB_META)[ClubName]["icon"] }) {
  const cls = "h-4 w-4 text-[#D4B074]";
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-300/20 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#6EE7B7]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#6EE7B7]" />
              <span>{participant ? "Profile" : "Login"}</span>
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
                ["Missions (22)", "events"],
                ["9 Shrishti Clubs", "clubs"],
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
                  className="hover:text-[#BFF0D5] hover:underline"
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
            className="flex items-center gap-2 hover:text-[#BFF0D5]"
          >
            <Phone className="h-3.5 w-3.5 text-[#6EE7B7]" /> {siteConfig.contact.enquiryPhone.display}
          </a>
          <a
            href={`mailto:${siteConfig.contact.email}`}
            className="flex items-center gap-2 hover:text-[#BFF0D5]"
          >
            <Mail className="h-3.5 w-3.5 text-[#D4B074]" /> {siteConfig.contact.email}
          </a>
          <a
            href={siteConfig.contact.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:text-[#BFF0D5]"
          >
            <Instagram className="h-3.5 w-3.5 text-[#D4B074]" /> {siteConfig.contact.instagram.handle}
          </a>
          <p className="pt-1 text-[11px] text-[#94A3B8]">
            Student Coordinators: {studentCoords.map((s) => s.name).join(" · ")}
          </p>
          <p className="text-[11px] text-[#94A3B8]">
            Faculty Coordinators: {facultyCoords.map((f) => f.name).join(" · ")}
          </p>
        </div>
      </div>

      <p className="mt-8 border-t border-sky-300/20 pt-5 text-center text-[11px] text-[#94A3B8]">
        © 2027 {siteConfig.college} · {siteConfig.presentedBy} ({BRAND.org}). All rights reserved.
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
    <main className="min-h-screen w-full pt-24 pb-28 sm:pb-32">
      <div className="w-full space-y-10 px-4 sm:px-8 lg:px-12">
        <div className="hud-panel rounded-2xl p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-xs font-bold tracking-wider text-[#6EE7B7] uppercase">
                About {BRAND.name}
              </p>
              <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
                Two Days of Culture, Stage, Art &amp; Literature
              </h1>
              <p className="text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Presented by {siteConfig.presentedBy} at {siteConfig.college} (Since{" "}
                {siteConfig.since}), {BRAND.name} brings together visiting college contingents across{" "}
                {siteConfig.categories.length} cultural clusters, {CLUB_NAMES.length} student clubs,
                and <strong className="text-white">{eventsData.length} missions</strong> — all
                under one flat pass of {REGISTRATION_FEE_DISPLAY}.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:col-span-5">
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4 text-center">
                <p className="font-display text-2xl font-bold text-[#6EE7B7]">{eventsData.length}</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Events</p>
              </div>
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4 text-center">
                <p className="font-display text-2xl font-bold text-[#D4B074]">05</p>
                <p className="mt-1 text-xs text-[#94A3B8]">Clusters</p>
              </div>
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4 text-center">
                <p className="font-display text-2xl font-bold text-white">₹531</p>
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
            <p className="text-xs font-bold tracking-wider text-[#D4B074] uppercase">
              Main Stage Evenings &amp; Downloads
            </p>
            <h3 className="font-display mt-2 text-xl font-bold text-white">
              Proshows, Rulebooks &amp; Acknowledgements
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              {buildFeeShortLine(false)} Confirmed schedule highlights include{" "}
              <strong className="text-white">DJ / Concert</strong> (Day 1, 4:30 – 7:30 PM, Main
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
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-sky-300/20 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#6EE7B7]"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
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
    </main>
  );
}

/* =====================================================================
   COMPETITIONS & CATEGORIES PAGE
   ===================================================================== */
export function EventsPage({
  guided = false,
  preset,
  onClearPreset,
  participant,
  team,
  isTeamLeader = false,
  selectedMissionSlugs = [],
  onToggleMission,
  onOpenLogin,
}: {
  preset: EventFilterPreset;
  guided?: boolean;
  onClearPreset: () => void;
  participant: LoggedInParticipant | null;
  team?: TeamRecord | null;
  isTeamLeader?: boolean;
  selectedMissionSlugs?: string[];
  onToggleMission?: (ev: EventItem) => { ok: boolean; error?: string };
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
  const [mobileDialogOpen, setMobileDialogOpen] = useState(false);
  const [missionNotice, setMissionNotice] = useState<string | null>(null);
  const [showMissionsGuideModal, setShowMissionsGuideModal] = useState(!guided);
  const [coordinatorsDialogEvent, setCoordinatorsDialogEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    if (!coordinatorsDialogEvent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCoordinatorsDialogEvent(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [coordinatorsDialogEvent]);

  useEffect(() => {
    if (!mobileDialogOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDialogOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileDialogOpen]);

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
      if (selectedMode === "solo" && ev.mode !== "solo") return false;
      if (selectedMode === "team" && ev.mode === "solo") return false;
      if (q) {
        const hay = `${ev.title} ${ev.tagline} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(compareMissionTimes);
  }, [selectedCategory, selectedClub, selectedVenue, selectedDay, selectedMode, searchQuery]);

  const activeIndex = useMemo(() => {
    const found = filteredEvents.findIndex((ev) => ev.slug === activeSlug);
    return found >= 0 ? found : 0;
  }, [filteredEvents, activeSlug]);

  const activeEvent = filteredEvents[activeIndex] ?? null;
  const activeCategory = activeEvent
    ? siteConfig.categories.find((c) => c.slug === activeEvent.categorySlug)
    : null;

  const stageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMissionNotice(null);
    stageRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [activeEvent?.slug]);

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
    <>
    <main className="thor-events flex flex-col pt-18 pb-24 sm:pt-20 lg:h-[100dvh] lg:overflow-hidden lg:pb-4">
      <div className="thor-events__backdrop" aria-hidden="true">
        <div className="thor-events__grid" />
        <div className="thor-events__halftone" />
        <div className="thor-events__orb-left" />
        <div className="thor-events__orb-right" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1680px] flex-1 flex-col gap-2.5 px-3 sm:px-5 lg:px-7">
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
                  data-guide="category"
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

          <div className="relative w-full lg:w-[280px] shrink-0">
            <Search
              style={{ color: "var(--ev-text-muted)" }}
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mission, club, venue..."
              aria-label="Search missions"
              className="thor-events__search !py-2 !text-xs sm:!py-2.5 sm:!text-sm"
            />
          </div>
        </div>

        <div className="flex flex-nowrap items-center gap-1 overflow-x-auto sm:flex-wrap sm:gap-1.5 sm:overflow-visible">
            {(["all", 1, 2] as const).map((day) => (
              <button
                key={String(day)}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`thor-events__chip shrink-0 cursor-pointer whitespace-nowrap !px-2 !py-1 !text-[10px] sm:!px-3 sm:!py-1.5 sm:!text-xs ${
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
                className={`thor-events__chip shrink-0 cursor-pointer whitespace-nowrap !px-2 !py-1 !text-[10px] sm:!px-3 sm:!py-1.5 sm:!text-xs ${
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

        {!activeEvent ? (
          <div
            style={{ backgroundColor: "var(--ev-surface)", borderColor: "var(--ev-border)" }}
            className="border p-12 text-center"
          >
            <p className="thor-events__kicker justify-center">No Matches</p>
            <h2 className="font-display mt-2 text-xl font-bold">
              No missions found for these filters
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
          <div className="thor-archive min-h-0 flex-1">
            <aside aria-label="Event selector" className="thor-archive__rail order-1">
              {filteredEvents.map((ev, idx) => {
                const isSelected = ev.slug === activeEvent.slug;
                return (
                  <button
                    key={ev.slug}
                    data-guide="mission"
                    type="button"
                    onClick={() => {
                      setActiveSlug(ev.slug);
                      if (window.innerWidth < 1024) setMobileDialogOpen(true);
                    }}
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
                        Day {ev.day} · {ev.timeDisplay ?? formatTimeRange(ev)} · {ev.venue ?? "TCE Campus"}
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

            <div
              onClick={() => {
                if (mobileDialogOpen) setMobileDialogOpen(false);
              }}
              className={
                mobileDialogOpen
                  ? "fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-2.5 backdrop-blur-sm lg:static lg:z-auto lg:order-2 lg:block lg:h-full lg:min-h-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
                  : "hidden lg:order-2 lg:block lg:h-full lg:min-h-0"
              }
            >
              <div
                role={mobileDialogOpen ? "dialog" : undefined}
                aria-modal={mobileDialogOpen ? true : undefined}
                onClick={(e) => e.stopPropagation()}
                className="thor-stage-shell relative max-h-[88dvh] w-full max-w-2xl lg:h-full lg:max-h-full lg:max-w-none lg:min-h-0"
              >
                {/* Mobile-only close button for open scroll dialog */}
                <button
                  type="button"
                  onClick={() => setMobileDialogOpen(false)}
                  aria-label="Close mission details"
                  className="absolute -top-5 -right-2 z-30 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/70 bg-[#120d0a]/95 text-[#F2ECE1] shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-transform active:scale-95 lg:hidden"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
                <section
                  ref={stageRef}
                  aria-label={`Spotlight: ${activeEvent.title}`}
                  className={`thor-stage parchment-scroll flex flex-col lg:h-full lg:min-h-0 lg:overflow-y-auto ${
                    mobileDialogOpen ? "thor-stage--modal" : ""
                  }`}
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

              {/* Primary Action Bar at Top of Card: Add to Cart + Rulebook PDF */}
              <div className="relative z-10 mt-5 space-y-2.5">
                <p className="rounded border border-[#5e4226]/30 bg-[#1b140d]/10 px-3 py-1.5 text-[11px] font-semibold text-[#3a2818]">
                  {activeEvent.mode === "solo"
                    ? "Solo Event: Only the currently signed-in participant can select and participate."
                    : team
                      ? isTeamLeader
                        ? `Team Event (${team.teamName}): As Team Leader, your selection applies to your entire team.`
                        : `Team Event (${team.teamName}): Only your Team Leader can select or remove this event.`
                      : "Team Event: Create a team in your Profile first — only the Team Leader can select Team events."}
                </p>

                {missionNotice ? (
                  <p
                    role="alert"
                    className="rounded border border-amber-800/40 bg-amber-900/15 px-3 py-2 text-xs font-semibold text-[#5c2c0e]"
                  >
                    {missionNotice}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  {participant && onToggleMission ? (
                    (() => {
                      const isSelected = selectedMissionSlugs.includes(activeEvent.slug);
                      const clash = isSelected
                        ? null
                        : findClashingMission(activeEvent, selectedMissionSlugs);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onToggleMission(activeEvent);
                            setMissionNotice(res.ok ? null : res.error ?? "Time overlap detected.");
                          }}
                          className="thor-stage__btn-primary cursor-pointer"
                          style={
                            isSelected
                              ? { background: "linear-gradient(135deg, #0b4f40 0%, #0f6b56 100%)" }
                              : clash
                                ? {
                                    background: "linear-gradient(135deg, #7c3f16 0%, #9a4f1c 100%)",
                                    borderColor: "#5c2c0e",
                                  }
                                : undefined
                          }
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>In Cart (Remove)</span>
                            </>
                          ) : clash ? (
                            <span>
                              Clashes · {clash.title} ({formatTimeRange(clash)})
                            </span>
                          ) : (
                            <>
                              <span>Add to Cart</span>
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </>
                          )}
                        </button>
                      );
                    })()
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-[#6e6559]/60 bg-[#7a7368]/35 px-5 py-2.5 font-display text-xs font-bold tracking-[0.08em] text-[#4a4339] uppercase transition-colors hover:border-[#0f6b56] hover:bg-[#7a7368]/50"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add to Cart · Login First</span>
                    </button>
                  )}

                  {activeEvent.rulebooks?.map((rb) => (
                    <a
                      key={rb.url}
                      href={rb.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="thor-stage__btn-secondary"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{rb.label || "Rulebook PDF"}</span>
                    </a>
                  ))}
                </div>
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

              {activeEvent.eligibility || activeEvent.format ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-6 grid gap-3 border-t pt-5 sm:grid-cols-2"
                >
                  {activeEvent.eligibility ? (
                    <div className="thor-stage__stat">
                      <p className="thor-stage__stat-label">Eligibility</p>
                      <p
                        style={{ color: "var(--ev-text-secondary)" }}
                        className="mt-1 text-xs leading-relaxed"
                      >
                        {activeEvent.eligibility}
                      </p>
                    </div>
                  ) : null}
                  {activeEvent.format ? (
                    <div className="thor-stage__stat">
                      <p className="thor-stage__stat-label">Format</p>
                      <p
                        style={{ color: "var(--ev-text-secondary)" }}
                        className="mt-1 text-xs leading-relaxed"
                      >
                        {activeEvent.format}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {activeEvent.objectives ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-5 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Objectives
                  </p>
                  <p
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-2 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.objectives}
                  </p>
                </div>
              ) : null}

              {activeEvent.rules.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-6 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Official Rules ({activeEvent.rules.length})
                  </p>
                  <ul
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-3 space-y-2 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.rules.map((rule, rIdx) => (
                      <li key={rIdx} className="flex gap-2.5">
                        <span
                          style={{ color: "var(--ev-secondary)" }}
                          className="shrink-0 font-mono-hud text-xs font-bold"
                        >
                          {String(rIdx + 1).padStart(2, "0")}
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activeEvent.requiredMaterials && activeEvent.requiredMaterials.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-5 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Required Materials
                  </p>
                  <ul
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.requiredMaterials.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activeEvent.judgingCriteria && activeEvent.judgingCriteria.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-5 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Judging Criteria
                  </p>
                  <ul
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.judgingCriteria.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activeEvent.disqualification && activeEvent.disqualification.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-5 border-t pt-5"
                >
                  <p className="font-mono-hud text-[11px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                    Disqualification
                  </p>
                  <ul
                    style={{ color: "var(--ev-text-secondary)" }}
                    className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed sm:text-sm"
                  >
                    {activeEvent.disqualification.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {activeEvent.coordinators.length > 0 ? (
                <div
                  style={{ borderColor: "var(--ev-border)" }}
                  className="relative z-10 mt-5 border-t pt-5"
                >
                  <p
                    style={{ color: "var(--ev-primary)" }}
                    className="font-mono-hud text-[11px] font-bold tracking-[0.16em] uppercase"
                  >
                    Event Coordinators
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {activeEvent.coordinators.map((coord) => (
                      <div
                        key={coord.name}
                        role="button"
                        tabIndex={0}
                        onClick={() => setCoordinatorsDialogEvent(activeEvent)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setCoordinatorsDialogEvent(activeEvent);
                          }
                        }}
                        className="thor-stage__stat flex cursor-pointer items-center gap-3 text-left transition hover:border-[#D4B074]/60 hover:bg-white/[0.06]"
                        title="View all event coordinators"
                      >
                        {coord.photoUrl ? (
                          <img
                            src={coord.photoUrl}
                            alt={coord.name}
                            className="h-10 w-10 shrink-0 rounded-full border object-cover"
                            style={{ borderColor: "var(--ev-primary)" }}
                          />
                        ) : (
                          <span
                            style={{
                              borderColor: "var(--ev-primary)",
                              color: "var(--ev-primary)",
                            }}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono-hud text-xs font-bold"
                          >
                            {coord.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0 leading-tight">
                          <p className="truncate text-xs font-bold">{coord.name}</p>
                          <p
                            style={{ color: "var(--ev-text-muted)" }}
                            className="mt-0.5 truncate font-mono-hud text-[10px] uppercase"
                          >
                            {coord.role ?? "Coordinator"}
                          </p>
                          {coord.phone ? (
                            <a
                              href={`tel:${coord.phone.replace(/\s+/g, "")}`}
                              onClick={(e) => e.stopPropagation()}
                              style={{ color: "var(--ev-secondary)" }}
                              className="mt-0.5 inline-flex items-center gap-1 font-mono-hud text-[11px] font-semibold hover:underline"
                            >
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              <span>{coord.phone}</span>
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              </section>
              </div>
            </div>
          </div>
        )}
      </div>

    </main>

    {coordinatorsDialogEvent ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="missions-coordinators-title"
        className="fixed inset-0 z-[140] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        onClick={() => setCoordinatorsDialogEvent(null)}
      >
        <div
          className="relative max-h-[88vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-[#D4B074]/30 bg-[#0b1316]/95 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.9)] sm:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="font-mono-hud text-[10px] font-semibold tracking-[0.22em] text-[#6EE7B7] uppercase">
                {coordinatorsDialogEvent.club ?? "Event"} · Day {coordinatorsDialogEvent.day}
              </p>
              <h3
                id="missions-coordinators-title"
                className="font-display mt-1 text-xl font-bold tracking-wide text-[#F2ECE1] uppercase sm:text-2xl"
              >
                {coordinatorsDialogEvent.title} — Event Coordinators
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setCoordinatorsDialogEvent(null)}
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-[#CBD5E1] transition hover:border-[#D4B074]/50 hover:text-white"
              aria-label="Close coordinators dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 flex flex-nowrap items-stretch justify-center gap-3 sm:gap-4">
            {coordinatorsDialogEvent.coordinators.map((coord, idx) => (
              <div
                key={`${coordinatorsDialogEvent.slug}-${coord.name}-${idx}`}
                className="min-w-0 max-w-[230px] flex-1"
              >
                <CleanTeamCard
                  compact
                  member={{
                    id: `mission-coord-${coordinatorsDialogEvent.slug}-${idx}`,
                    name: coord.name,
                    role: coord.role ?? "Event Coordinator",
                    subtitle: coordinatorsDialogEvent.title,
                    photoUrl: coord.photoUrl,
                    phone: coord.phone,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    ) : null}

    {showMissionsGuideModal ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="missions-guide-title"
        className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        onClick={() => setShowMissionsGuideModal(false)}
      >
        <div
          className="relative w-full max-w-md rounded-2xl border border-[#D4B074]/45 bg-[#0b1316] p-5 text-[#F2ECE1] shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#D4B074]/20 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D4B074]/40 bg-[#D4B074]/10 text-[#FFD166]">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.2em] text-[#D4B074] uppercase">
                  Important Notice
                </p>
                <h2
                  id="missions-guide-title"
                  className="font-display text-base font-bold text-[#FFF6DC]"
                >
                  Confirm &amp; Lock in Mission Cart
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowMissionsGuideModal(false)}
              aria-label="Close notice"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#CFD9D2] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#CFD9D2]">
            <p>
              After selecting your missions here, go to the{" "}
              <strong className="text-[#FFD166]">Mission Cart</strong> page to{" "}
              <strong className="text-white">Confirm &amp; Lock</strong> your selected missions.
            </p>
            <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5 font-medium text-amber-200">
              Once your missions are confirmed and locked, you cannot add, remove, or edit them.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMissionsGuideModal(false)}
              className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-[#D4B074]/40 bg-[#D4B074]/15 px-4 text-xs font-bold text-[#FFD166] transition hover:bg-[#D4B074]/25"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    ) : null}
    </>
  );
}

/* =====================================================================
   9 SHRISHTI CLUBS PAGE — YGGDRASIL WORLD TREE EXPERIENCE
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
      if (selectedMode === "solo" && ev.mode !== "solo") return false;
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
    <main className="w-full bg-transparent">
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
    <main className="min-h-screen w-full pt-20 pb-24">
      <div className="w-full space-y-6 px-4 sm:px-8 lg:px-12">
        {/* Centered, high-impact Heimdall's Vision 360° Portal */}
        <HeimdallHeroPortal />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#6EE7B7] uppercase">
              Time Zone: IST (Asia/Kolkata)
            </p>
          </div>
          <div className="flex gap-2">
            {([1, 2] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setTimelineDay(d)}
                data-guide={d === 2 ? "schedule-day" : undefined}
                className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                  timelineDay === d
                    ? "bg-[#0F6B56] text-white"
                    : "border border-sky-300/20 bg-white/5 text-[#CBD5E1] hover:text-white"
                }`}
              >
                Day {d} · {d === 1 ? "23 Jan 2027" : "24 Jan 2027"}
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
                  <span className="font-mono-hud text-xs font-semibold text-[#6EE7B7]">
                    {slot.timeDisplay}
                  </span>
                  {slot.club ? (
                    <span className="rounded-md border border-sky-300/20 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#CBD5E1]">
                      {slot.club}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display mt-2 text-sm font-bold text-white">{slot.title}</h2>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#D4B074]" />
                    {slot.venue ?? "TCE Campus"}
                  </span>
                  {linkedEvent ? (
                    <button
                      type="button"
                      onClick={() => onSelectEvent(linkedEvent)}
                      data-guide="schedule-event"
                      className="text-xs font-semibold text-[#6EE7B7] hover:underline"
                    >
                      Details →
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

/* =====================================================================
   CAMPUS VENUES, LEADERBOARD & COLLEGES PAGE
   ===================================================================== */
export function VenuesPage({
  participant,
  onSelectEvent,
  onOpenEventsWithFilter,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  onSelectEvent?: (ev: EventItem) => void;
  onOpenEventsWithFilter: (preset: EventFilterPreset) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  return (
    <main className="w-full bg-transparent">
      <HeimdallVision
        allEvents={eventsData}
        onSelectEvent={onSelectEvent}
        onOpenEventsWithFilter={onOpenEventsWithFilter}
      />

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
    <main className="min-h-screen w-full pt-24 pb-28 sm:pb-32">
      <div className="w-full px-4 sm:px-8 lg:px-12">
        <div className="hud-panel hud-panel-gold grid gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <p className="text-xs font-bold tracking-wider text-[#6EE7B7] uppercase">
              Official Registration
            </p>
            <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
              Register for {BRAND.name}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              One flat fee of <strong className="text-[#D4B074]">{REGISTRATION_FEE_DISPLAY}</strong>{" "}
              grants access across all {eventsData.length} missions (subject to schedule &amp;
              rulebook eligibility). Complete the official Google Form before{" "}
              <strong className="text-white">{siteConfig.registrationDeadline.display}</strong>, then
              sign in using your Participant ID and Date of Birth.
            </p>
            <ul className="space-y-2 text-sm text-[#CBD5E1]">
              <li>1. Click “Open Registration Form” below (opens in a new tab).</li>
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
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-sky-300/20 bg-white/5 px-6 text-sm font-semibold text-white hover:border-[#6EE7B7]"
              >
                <LogIn className="h-4 w-4 text-[#6EE7B7]" />
                <span>{participant ? "View My Pass" : "Participant Login"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-sky-300/20 bg-white p-6 text-center text-[#071011] lg:col-span-4">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Scan to register for TRACES’27"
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
              className="mt-1 text-xs font-semibold text-[#0F6B56] underline"
            >
              Direct Registration Link
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

/* =====================================================================
   MEET OUR TEAM PAGE
   ===================================================================== */
export function TeamStayPage(_props: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const facultyCoords = teamData.filter((m) => m.group === "Faculty Coordinators");
  const studentCoords = teamData.filter((m) => m.group === "Students in Charge");

  return (
    <main className="min-h-screen w-full pt-24 pb-16">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-8 lg:px-12">
        <header>
          <p className="text-xs font-bold tracking-wider text-[#6EE7B7] uppercase">
            {BRAND.org} · {siteConfig.collegeShort}
          </p>
          <p className="mt-1 max-w-2xl text-sm text-[#94A3B8]">
            The student coordinators, faculty mentors, and club representatives bringing{" "}
            {BRAND.name} to life.
          </p>
        </header>

        <section className="hud-panel rounded-2xl p-6 sm:p-8">
          <p className="mb-4 text-xs font-bold tracking-wider text-[#D4B074] uppercase">
            Student &amp; Faculty Coordinators
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studentCoords.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3.5 rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4"
              >
                {m.photoUrl ? (
                  <img
                    src={m.photoUrl}
                    alt={m.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sky-300/20 bg-white/5 text-xs font-bold text-[#BFF0D5]">
                    {m.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#D4B074]">Student Coordinator</p>
                  <p className="truncate text-sm font-bold text-white">{m.name}</p>
                  <p className="text-[11px] text-[#94A3B8]">{BRAND.orgHostShort}</p>
                </div>
              </div>
            ))}
            {facultyCoords.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-3.5 rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sky-300/20 bg-white/5 text-xs font-bold text-[#6EE7B7]">
                  FC
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#6EE7B7]">Faculty Coordinator</p>
                  <p className="truncate text-sm font-bold text-white">{f.name}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="hud-panel rounded-2xl p-6 sm:p-8">
          <p className="mb-4 text-xs font-bold tracking-wider text-[#6EE7B7] uppercase">
            9 Shrishti Club Representatives
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DEFAULT_CLUB_REPRESENTATIVES.map((rep) => (
              <div
                key={rep.club}
                className="rounded-xl border border-sky-300/20 bg-[#071011]/80 px-4 py-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6EE7B7]">{rep.club}</span>
                  <span className="text-[10px] text-[#94A3B8]">TBA</span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-white">{rep.name}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

/* =====================================================================
   ACCOMMODATION, FAQs & CONTACT PAGE
   ===================================================================== */
export function ContactPage(_props: {
  participant: LoggedInParticipant | null;
  onNavigatePage: (page: PageRoute) => void;
  onSelectEvent?: (ev: EventItem) => void;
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
    <main className="min-h-screen w-full pt-24 pb-28 sm:pb-32">
      <div className="grid w-full gap-6 px-4 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#6EE7B7]" />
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
                    data-guide={isOpen ? "answer" : "question"}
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
          <p className="text-xs font-bold tracking-wider text-[#D4B074] uppercase">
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
            <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-300/20 bg-[#071011]/80 px-3.5 py-2.5">
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="flex items-center gap-2 font-mono-hud font-semibold text-[#BFF0D5] hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>{siteConfig.contact.enquiryPhone.display}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.enquiryPhone.display, "phone")}
                aria-label="Copy helpline phone number"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-sky-300/20 text-[#CBD5E1] hover:border-[#6EE7B7]"
              >
                {copiedContact === "phone" ? (
                  <Check className="h-3.5 w-3.5 text-[#BFF0D5]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-300/20 bg-[#071011]/80 px-3.5 py-2.5">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="flex min-w-0 items-center gap-2 text-[#CBD5E1] hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#D4B074]" />
                <span className="truncate">{siteConfig.contact.email}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.email, "email")}
                aria-label="Copy official email"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-sky-300/20 text-[#CBD5E1] hover:border-[#D4B074]"
              >
                {copiedContact === "email" ? (
                  <Check className="h-3.5 w-3.5 text-[#BFF0D5]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <a
              href={siteConfig.contact.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-sky-300/20 bg-[#071011]/80 px-3.5 py-2.5 text-[#CBD5E1] hover:border-[#6EE7B7] hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Instagram className="h-4 w-4 shrink-0 text-[#D4B074]" />
                <span className="font-semibold">{siteConfig.contact.instagram.handle}</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#94A3B8]" />
            </a>
          </div>
        </div>

        <section className="hud-panel rounded-2xl p-6 sm:p-8 lg:col-span-12">
          <div className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-[#D4B074]" />
            <h2 className="font-display text-2xl font-bold text-white">
              Accommodation &amp; Stay
            </h2>
          </div>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#CBD5E1]">
            Outstation participants may contact the Accommodation Coordinator directly with their
            College Name, confirmed {BRAND.name} Registration ID, and travel dates.
          </p>

          <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-lg border border-sky-300/20 bg-[#071011]/80 p-3.5">
                <p className="text-[10px] tracking-wider text-[#94A3B8] uppercase">
                  Accommodation Basis
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {DEFAULT_ACCOMMODATION_CONFIG.availabilityStatus ?? "First Come, First Served"}
                </p>
              </div>

              <ul className="space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
                {DEFAULT_ACCOMMODATION_CONFIG.instructions.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#6EE7B7]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-5 lg:col-span-5">
              <p className="text-[11px] font-medium text-[#94A3B8]">Accommodation Coordinator</p>
              <p className="font-display mt-1 text-base font-bold text-white">
                {DEFAULT_ACCOMMODATION_CONFIG.coordinatorName}
              </p>
              <p className="font-mono-hud text-sm font-semibold text-[#BFF0D5]">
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#6EE7B7]/45 bg-[#6EE7B7]/10 px-4 text-xs font-semibold text-[#BFF0D5]"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
