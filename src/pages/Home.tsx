import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  BookOpen,
  Calendar,
  ChevronDown,
  ExternalLink,
  Flame,
  HelpCircle,
  LogIn,
  MapPin,
  Music,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Theater,
  Zap,
} from "lucide-react";
import { Countdown } from "@/components/Countdown";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { TracesLogoAssembly } from "@/components/TracesLogoAssembly";
import { BRAND } from "@/config/brand";
import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { CLUB_NAMES } from "@/data/team";
import type { PageRoute } from "@/types/navigation";

type RealmId = "asgard" | "midgard" | "bifrost" | "vanaheim";

const REALMS: { id: RealmId; code: string; name: string; subtitle: string }[] = [
  { id: "asgard", code: "REALM-01", name: "ASGARD", subtitle: "Odinforce Gold · Storm Blue" },
  { id: "midgard", code: "REALM-02", name: "MIDGARD", subtitle: "Thunder Cyan · Steel Silver" },
  { id: "bifrost", code: "REALM-03", name: "BIFROST", subtitle: "Prismatic Teal · Violet Rift" },
  { id: "vanaheim", code: "REALM-04", name: "VANAHEIM", subtitle: "Emerald Pulse · Royal Amber" },
];

const COMMAND_HUB_ITEMS: {
  page: PageRoute;
  code: string;
  title: string;
  desc: string;
  icon: typeof Calendar;
}[] = [
  {
    page: "clubs",
    code: "HUB-01",
    title: `${CLUB_NAMES.length} Shristhi Clubs`,
    desc: "Explore every student wing hosting competitions.",
    icon: Flame,
  },
  {
    page: "schedule",
    code: "HUB-02",
    title: "2-Day Schedule",
    desc: "Day 1 & Day 2 timelines across campus stages.",
    icon: Calendar,
  },
  {
    page: "venues",
    code: "HUB-03",
    title: "Campus Venues",
    desc: "Auditoriums, arenas, and directions to TCE.",
    icon: MapPin,
  },
  {
    page: "register",
    code: "HUB-04",
    title: "Registration & QR",
    desc: `Flat ${REGISTRATION_FEE_DISPLAY} pass with instant QR.`,
    icon: Rocket,
  },
  {
    page: "team",
    code: "HUB-05",
    title: "Team & Stay",
    desc: "Coordinators and outstation accommodation desk.",
    icon: BedDouble,
  },
  {
    page: "contact",
    code: "HUB-06",
    title: "FAQs & Contact",
    desc: "Official helpline, rules guidance, and support.",
    icon: HelpCircle,
  },
];

function ClusterIcon({ name }: { name: string }) {
  const cls = "h-5 w-5";
  if (name === "music") return <Music className={cls} />;
  if (name === "drama") return <Theater className={cls} />;
  if (name === "palette") return <Palette className={cls} />;
  if (name === "book-open") return <BookOpen className={cls} />;
  return <Star className={cls} />;
}

/**
 * TRACES'27 Thor-themed Home page inspired by spiderverses.com:
 * - Interactive "Jump Realm" dimensional shift (Asgard / Midgard / Bifrost / Vanaheim)
 * - Sharp chamfered comic-mythic hero + integrated live countdown deck
 * - Five Cluster Dossier Files & Asgardian Command Hub quick portals
 */
export function Home({
  participant,
  onOpenLogin,
  onNavigatePage,
  showLegacyIntro = true,
}: {
  participant: LoggedInParticipant | null;
  onOpenLogin: () => void;
  onNavigatePage: (page: PageRoute) => void;
  showLegacyIntro?: boolean;
}) {
  const [realmIndex, setRealmIndex] = useState(0);
  const [jumping, setJumping] = useState(false);
  const jumpTimerRef = useRef<number | null>(null);

  const activeRealm = REALMS[realmIndex] ?? REALMS[0]!;
  const closed = isRegistrationClosed();
  const daysLeftToDeadline = Math.max(
    0,
    Math.ceil((Date.parse(siteConfig.registrationDeadline.iso) - Date.now()) / 86_400_000)
  );

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of siteConfig.categories) map[c.slug] = 0;
    for (const ev of eventsData) map[ev.categorySlug] = (map[ev.categorySlug] ?? 0) + 1;
    return map;
  }, []);

  const handleJumpRealm = useCallback(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setRealmIndex((prev) => (prev + 1) % REALMS.length);
      return;
    }
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    setJumping(true);
    setRealmIndex((prev) => (prev + 1) % REALMS.length);
    jumpTimerRef.current = window.setTimeout(() => {
      setJumping(false);
      jumpTimerRef.current = null;
    }, 240);
  }, []);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  const handleScrollToCountdown = () => {
    document.getElementById("countdown-section")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main
      data-realm={activeRealm.id}
      className={`thor-home ${jumping ? "thor-home--jumping" : ""}`}
    >
      {/* Brief lightning flash when jumping between Thor realms */}
      <div
        aria-hidden="true"
        className={`thor-realm-flash ${jumping ? "thor-realm-flash--active" : ""}`}
      />

      {/* Full-viewport Logo Intro (bypassed when OdinforceIntro handles initial entry) */}
      {showLegacyIntro ? (
        <section
          aria-label={`${BRAND.name} logo`}
          style={{ backgroundColor: "#060914" }}
          className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-6 pt-24 pb-16 sm:px-10 sm:pt-28"
        >
          <img
            src={siteConfig.logos.logoBg}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-40 blur-[1px] select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#050914]/30"
          />
          <div
            aria-hidden="true"
            style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--thor-bg))" }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
          />
          <TracesLogoAssembly className="z-10" />
        </section>
      ) : null}

      {/* Layered Storm Grid + Halftone + Glow Orbs */}
      <div className="thor-backdrop" aria-hidden="true">
        <div className="thor-backdrop__grid" />
        <div className="thor-backdrop__halftone" />
        <div className="thor-backdrop__orb thor-backdrop__orb--left" />
        <div className="thor-backdrop__orb thor-backdrop__orb--right" />
        <div className="thor-backdrop__bolt" />
      </div>

      {/* =================================================================
          SECTION 1: ASGARDIAN HERO & REALM JUMP CONTROLS
          ================================================================= */}
      <section className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col items-center justify-center px-4 pt-28 pb-16 sm:px-8 lg:px-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column — Headline, Lore, CTAs */}
          <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
            {/* Top Status Row: Realm Badge + Interactive Jump Realm */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              <span className="thor-badge">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {activeRealm.code} // {activeRealm.name}
                </span>
              </span>

              <button
                type="button"
                onClick={handleJumpRealm}
                className="thor-btn-realm cursor-pointer"
                aria-label="Jump to next Thor realm theme"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Jump Realm</span>
              </button>
            </div>

            {/* Institutional Crest */}
            <div
              style={{
                borderColor: "var(--thor-border)",
                backgroundColor: "var(--thor-surface)",
                color: "var(--thor-text-secondary)",
              }}
              className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 border px-3.5 py-1.5 text-[11px] font-semibold lg:justify-start"
            >
              <img
                src={siteConfig.logos.tce}
                alt={siteConfig.college}
                className="h-5 w-5 rounded-full bg-white object-contain p-0.5"
              />
              <span>
                {siteConfig.college} (Since {siteConfig.since}) · {siteConfig.presentedBy}
              </span>
            </div>

            {/* Bold Comic-Mythic Display Title */}
            <h1 className="font-display thor-hero__title mt-5 text-4xl sm:text-5xl lg:text-6xl xl:text-7xl">
              <span className="block">{BRAND.name}</span>
              <span className="thor-hero__electric block text-2xl sm:text-3xl lg:text-4xl mt-2">
                {siteConfig.descriptor}
              </span>
            </h1>

            <p
              style={{ color: "var(--thor-text-secondary)" }}
              className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
            >
              {siteConfig.subtitle} · {siteConfig.tagline}.{" "}
              <span className="thor-hero__accent font-semibold italic">
                “{siteConfig.motto}”
              </span>
            </p>

            {/* Primary Actions */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <a
                href={siteConfig.urls.registration}
                target="_blank"
                rel="noopener noreferrer"
                className="thor-btn-primary cursor-pointer"
              >
                <span>Register Now</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => onNavigatePage("events")}
                className="thor-btn-secondary cursor-pointer"
              >
                <span>Explore {eventsData.length} Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="thor-btn-secondary cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {participant ? `My Home (${participant.participantId})` : "Participant Login"}
                </span>
              </button>
            </div>

            {/* Metadata Strip */}
            <div
              style={{ color: "var(--thor-text-muted)" }}
              className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono-hud text-xs lg:justify-start"
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="thor-hero__electric h-3.5 w-3.5" />
                {siteConfig.dates.display}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="thor-hero__accent h-3.5 w-3.5" />
                {siteConfig.venue}
              </span>
              <span className="thor-hero__accent inline-flex items-center gap-1.5 font-bold">
                <Shield className="h-3.5 w-3.5" />
                {REGISTRATION_FEE_DISPLAY} · All Events
              </span>
            </div>
          </div>

          {/* Right Column — Official Emblem Poster Card + Key Stats */}
          <div className="lg:col-span-5">
            <div className="thor-panel thor-panel--accent-top mx-auto max-w-md p-6 sm:p-8">
              <div className="flex items-center justify-between font-mono-hud text-[11px]">
                <span className="thor-hero__accent font-bold tracking-[0.16em] uppercase">
                  OFFICIAL EMBLEM
                </span>
                <span style={{ color: "var(--thor-text-muted)" }}>
                  {activeRealm.subtitle}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-center py-4">
                <img
                  src={siteConfig.logos.traces}
                  alt={BRAND.name}
                  className="h-auto w-full max-w-[290px] object-contain"
                />
              </div>

              <div className="thor-divider my-5" aria-hidden="true" />

              {/* Compact 4-Metric Tactical Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  style={{
                    borderColor: "var(--thor-border)",
                    backgroundColor: "var(--thor-bg-alt)",
                  }}
                  className="border p-3 text-center"
                >
                  <p className="font-display thor-hero__accent text-xl font-extrabold">2 Days</p>
                  <p
                    style={{ color: "var(--thor-text-muted)" }}
                    className="font-mono-hud text-[10px] tracking-wider uppercase"
                  >
                    Intercollegiate
                  </p>
                </div>
                <div
                  style={{
                    borderColor: "var(--thor-border)",
                    backgroundColor: "var(--thor-bg-alt)",
                  }}
                  className="border p-3 text-center"
                >
                  <p className="font-display thor-hero__electric text-xl font-extrabold">
                    {eventsData.length}
                  </p>
                  <p
                    style={{ color: "var(--thor-text-muted)" }}
                    className="font-mono-hud text-[10px] tracking-wider uppercase"
                  >
                    Competitions
                  </p>
                </div>
                <div
                  style={{
                    borderColor: "var(--thor-border)",
                    backgroundColor: "var(--thor-bg-alt)",
                  }}
                  className="border p-3 text-center"
                >
                  <p className="font-display text-xl font-extrabold">
                    {siteConfig.categories.length} Clusters
                  </p>
                  <p
                    style={{ color: "var(--thor-text-muted)" }}
                    className="font-mono-hud text-[10px] tracking-wider uppercase"
                  >
                    {CLUB_NAMES.length} Clubs
                  </p>
                </div>
                <div
                  style={{
                    borderColor: "var(--thor-border)",
                    backgroundColor: "var(--thor-bg-alt)",
                  }}
                  className="border p-3 text-center"
                >
                  <p className="font-display thor-hero__accent text-xl font-extrabold">TBA</p>
                  <p
                    style={{ color: "var(--thor-text-muted)" }}
                    className="font-mono-hud text-[10px] tracking-wider uppercase"
                  >
                    Prize Pool
                  </p>
                </div>
              </div>

              <p
                style={{ color: "var(--thor-text-muted)" }}
                className="mt-4 text-center font-mono-hud text-[11px]"
              >
                {closed ? (
                  <span>Registrations Closed ({siteConfig.registrationDeadline.display})</span>
                ) : (
                  <>
                    Deadline:{" "}
                    <strong className="thor-hero__accent">
                      {siteConfig.registrationDeadline.display}
                    </strong>{" "}
                    ({daysLeftToDeadline} {daysLeftToDeadline === 1 ? "day" : "days"} left)
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleScrollToCountdown}
          aria-label="Scroll down to countdown"
          style={{ color: "var(--thor-text-muted)" }}
          className="mt-10 inline-flex cursor-pointer flex-col items-center gap-1 font-mono-hud text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors hover:text-[var(--realm-primary)]"
        >
          <span>Storm Countdown</span>
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      <div className="thor-divider relative z-10" aria-hidden="true" />

      {/* =================================================================
          SECTION 2: INTEGRATED LIVE COUNTDOWN DECK
          ================================================================= */}
      <section
        id="countdown-section"
        aria-labelledby="countdown-heading"
        style={{ backgroundColor: "var(--thor-bg-alt)" }}
        className="relative z-10 scroll-mt-24 py-14 sm:scroll-mt-28 sm:py-16"
      >
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-12">
          <div className="space-y-3 text-center lg:col-span-5 lg:text-left">
            <p className="thor-section-kicker justify-center lg:justify-start">
              <span className="thor-dot" aria-hidden="true" />
              <span>Bifrost Opens In</span>
            </p>
            <h2
              id="countdown-heading"
              className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
            >
              {siteConfig.dates.display}
            </h2>
            <p
              style={{ color: "var(--thor-text-secondary)" }}
              className="text-sm leading-relaxed"
            >
              {siteConfig.venueFull}
            </p>
            <div className="pt-1">
              <span className="thor-badge">
                {closed
                  ? `Closed · ${siteConfig.registrationDeadline.display}`
                  : `Deadline ${siteConfig.registrationDeadline.display} · ${daysLeftToDeadline}d Left`}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center lg:col-span-7 lg:items-end">
            <div className="thor-panel thor-panel--accent-top w-full max-w-xl p-6 text-center sm:p-7">
              <Countdown
                targetIso={siteConfig.dates.startIso}
                endIso={siteConfig.dates.endIso}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="thor-divider relative z-10" aria-hidden="true" />

      {/* =================================================================
          SECTION 3: THE 5 CLUSTER DOSSIER FILES (Spider-Society Files vibe)
          ================================================================= */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="thor-section-kicker">
              <span className="thor-dot" aria-hidden="true" />
              <span>Realm Files // {siteConfig.categories.length} Clusters</span>
            </p>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Competition Realms
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigatePage("events")}
            className="thor-btn-realm cursor-pointer"
          >
            <span>Open Full Directory</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {siteConfig.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigatePage("events")}
              className="thor-panel thor-panel--interactive thor-panel--accent-top flex h-full cursor-pointer flex-col justify-between p-5 text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      borderColor: "var(--thor-border)",
                      color: "var(--realm-primary)",
                    }}
                    className="inline-flex h-10 w-10 items-center justify-center border"
                  >
                    <ClusterIcon name={cat.iconName} />
                  </span>
                  <span
                    style={{ color: "var(--thor-text-muted)" }}
                    className="font-mono-hud text-[10px] font-bold tracking-widest uppercase"
                  >
                    {cat.sectorCode}
                  </span>
                </div>

                <h3 className="font-display mt-4 text-base font-extrabold">{cat.shortName}</h3>
                <p
                  style={{ color: "var(--thor-text-secondary)" }}
                  className="mt-1.5 text-xs leading-relaxed"
                >
                  {cat.tagline}
                </p>
              </div>

              <div
                style={{ borderColor: "var(--thor-border)" }}
                className="mt-4 flex items-center justify-between border-t pt-3 font-mono-hud text-[11px] font-bold"
              >
                <span className="thor-hero__electric">
                  {countsByCategory[cat.slug] ?? 0} Events
                </span>
                <ArrowUpRight className="thor-hero__accent h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="thor-divider relative z-10" aria-hidden="true" />

      {/* =================================================================
          SECTION 4: ASGARDIAN COMMAND HUB (Network Portal Grid)
          ================================================================= */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-14 pb-24 sm:px-8 sm:pt-16 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="thor-section-kicker">
              <span className="thor-dot" aria-hidden="true" />
              <span>Portal Network</span>
            </p>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Asgardian Command Hub
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigatePage("about")}
            className="thor-btn-realm cursor-pointer"
          >
            <span>About &amp; Highlights</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMMAND_HUB_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigatePage(item.page)}
                className="thor-panel thor-panel--interactive flex h-full cursor-pointer items-start justify-between gap-4 p-5 text-left"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono-hud text-[10px] font-bold tracking-widest uppercase">
                    <span className="thor-hero__accent">{item.code}</span>
                  </div>
                  <h3 className="font-display mt-1.5 text-base font-extrabold">{item.title}</h3>
                  <p
                    style={{ color: "var(--thor-text-secondary)" }}
                    className="mt-1 text-xs leading-relaxed"
                  >
                    {item.desc}
                  </p>
                </div>

                <span
                  style={{
                    borderColor: "var(--thor-border)",
                    color: "var(--realm-secondary)",
                  }}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center border"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
