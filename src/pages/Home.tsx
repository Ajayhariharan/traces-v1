import { ArrowRight, Calendar, ChevronDown, ExternalLink, LogIn, MapPin } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { TracesLogoAssembly } from "@/components/TracesLogoAssembly";
import { BRAND } from "@/config/brand";
import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { CLUB_NAMES } from "@/data/team";
import type { PageRoute } from "@/types/navigation";

/**
 * Welcome page: logo-only full-viewport intro, main hero section, and live countdown band.
 * All other sections live as dedicated pages accessible from the top-right sidebar.
 */
export function Home({
  participant,
  onOpenLogin,
  onNavigatePage,
}: {
  participant: LoggedInParticipant | null;
  onOpenLogin: () => void;
  onNavigatePage: (page: PageRoute) => void;
}) {
  const closed = isRegistrationClosed();
  const daysLeftToDeadline = Math.max(
    0,
    Math.ceil((Date.parse(siteConfig.registrationDeadline.iso) - Date.now()) / 86_400_000)
  );

  const handleScrollToCountdown = () => {
    document.getElementById("countdown-section")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="w-full">
      {/* Full-viewport Logo Intro */}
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
          style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        />
        <TracesLogoAssembly className="z-10" />
      </section>

      <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pt-24 pb-20 sm:px-8 sm:pt-28">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
        {/* Institutional Crest Badge */}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1">
          <img
            src={siteConfig.logos.tce}
            alt={siteConfig.college}
            className="h-5 w-5 rounded-full bg-white object-contain p-0.5"
          />
          <span className="text-[11px] font-semibold text-[#C99A3E] sm:text-xs">
            {siteConfig.college} (Since {siteConfig.since}) · {siteConfig.presentedBy}
          </span>
        </div>

        {/* Main TRACES Logo */}
        <div className="mt-6 w-full max-w-[260px] px-2 sm:mt-7 sm:max-w-[340px]">
          <img
            src={siteConfig.logos.traces}
            alt={BRAND.name}
            className="mx-auto h-auto w-full object-contain"
          />
        </div>

        <h1 className="font-display mt-4 text-2xl font-extrabold text-white sm:text-4xl lg:text-5xl">
          {BRAND.name} — {siteConfig.descriptor}
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
          {siteConfig.subtitle} · {siteConfig.tagline}.
          <span className="ml-1.5 italic text-[#C99A3E]">“{siteConfig.motto}”</span>
        </p>

        {/* Key Details */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" />
            {siteConfig.dates.display}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#C99A3E]" />
            {siteConfig.venueFull}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C99A3E]/45 bg-[#C99A3E]/10 px-3 py-1.5 font-semibold text-[#C99A3E]">
            {REGISTRATION_FEE_DISPLAY} · All Events
          </span>
        </div>

        {/* Primary Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={siteConfig.urls.registration}
            target="_blank"
            rel="noopener noreferrer"
            className="glow-btn-assemble inline-flex h-10 items-center gap-2 rounded-lg px-6 text-xs font-semibold text-white sm:h-11 sm:text-sm"
          >
            <span>Register Now</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 text-xs font-semibold text-white hover:border-[#C99A3E] sm:h-11 sm:text-sm"
          >
            <LogIn className="h-4 w-4 text-[#60A5FA]" />
            <span>{participant ? `My Home (${participant.participantId})` : "Participant Login"}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage("events")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#C99A3E]/45 px-5 text-xs font-semibold text-[#C99A3E] hover:bg-[#C99A3E]/10 sm:h-11 sm:text-sm"
          >
            <span>Explore Events</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Compact Summary Row */}
        <div className="mt-7 grid w-full max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <div className="hud-panel rounded-xl px-3 py-3 text-center">
            <p className="font-display text-lg font-bold text-[#C99A3E]">2 Days</p>
            <p className="text-[11px] text-[#94A3B8]">Intercollegiate</p>
          </div>
          <div className="hud-panel rounded-xl px-3 py-3 text-center">
            <p className="font-display text-lg font-bold text-white">
              {siteConfig.categories.length} Clusters
            </p>
            <p className="text-[11px] text-[#94A3B8]">{CLUB_NAMES.length} Clubs</p>
          </div>
          <div className="hud-panel rounded-xl px-3 py-3 text-center">
            <p className="font-display text-lg font-bold text-[#60A5FA]">{eventsData.length}</p>
            <p className="text-[11px] text-[#94A3B8]">Competitions</p>
          </div>
          <div className="hud-panel rounded-xl px-3 py-3 text-center">
            <p className="font-display text-lg font-bold text-white">TBA</p>
            <p className="text-[11px] text-[#94A3B8]">Prize Pool</p>
          </div>
        </div>

          <p className="mt-4 font-mono-hud text-[11px] text-[#94A3B8]">
            Deadline: <strong className="text-[#C99A3E]">{siteConfig.registrationDeadline.display}</strong>{" "}
            ({daysLeftToDeadline} {daysLeftToDeadline === 1 ? "day" : "days"} left) · Use the menu button
            at the top right to explore all sections.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScrollToCountdown}
          aria-label="Scroll down to countdown"
          className="absolute bottom-6 left-1/2 inline-flex -translate-x-1/2 flex-col items-center gap-0.5 text-[11px] font-medium tracking-wider text-[#94A3B8] uppercase transition-colors hover:text-[#C99A3E]"
        >
          <span>Countdown</span>
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      <div
        aria-hidden="true"
        style={{
          backgroundImage: "linear-gradient(135deg, #B3202F, #E39A2D 55%, #F5B642)",
        }}
        className="h-[2px] w-full opacity-80"
      />

      {/* Fest Countdown & Key Highlights Band */}
      <section
        id="countdown-section"
        aria-labelledby="countdown-heading"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--border-color)",
        }}
        className="relative z-10 scroll-mt-24 border-b py-14 pb-24 sm:scroll-mt-28 sm:py-16 sm:pb-24"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 text-center lg:col-span-5 lg:text-left">
            <p className="font-mono-hud text-xs font-bold tracking-[0.2em] text-[#C99A3E] uppercase">
              Countdown to Inauguration
            </p>
            <h2
              id="countdown-heading"
              className="font-display text-2xl font-extrabold text-white sm:text-4xl"
            >
              {siteConfig.dates.display}
            </h2>
            <div className="pt-1">
              <div
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                }}
                className="relative inline-flex max-w-full items-center justify-center border px-7 py-2.5 text-center shadow-sm [clip-path:polygon(0%_0%,100%_0%,96%_50%,100%_100%,0%_100%,4%_50%)] sm:px-10"
              >
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-display text-sm font-bold sm:text-base">
                  {closed ? (
                    <span className="font-extrabold text-white">
                      Registrations Closed ({siteConfig.registrationDeadline.display})
                    </span>
                  ) : (
                    <>
                      <span className="text-[#CBD5E1]">Deadline:</span>
                      <span className="font-extrabold text-[#C99A3E]">
                        {siteConfig.registrationDeadline.display} ({daysLeftToDeadline}{" "}
                        {daysLeftToDeadline === 1 ? "day" : "days"} left)
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-5 lg:col-span-7 lg:items-end">
            <Countdown
              targetIso={siteConfig.dates.startIso}
              endIso={siteConfig.dates.endIso}
            />
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="hud-panel rounded-xl px-3.5 py-3 text-center">
                <p className="font-display text-lg font-extrabold text-[#C99A3E]">2 Days</p>
                <p className="text-[11px] text-[#94A3B8]">Intercollegiate</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-3 text-center">
                <p className="font-display text-lg font-extrabold text-white">
                  {siteConfig.categories.length} Clusters
                </p>
                <p className="text-[11px] text-[#94A3B8]">{CLUB_NAMES.length} Clubs</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-3 text-center">
                <p className="font-display text-lg font-extrabold text-[#60A5FA]">
                  {eventsData.length}
                </p>
                <p className="text-[11px] text-[#94A3B8]">Competitions</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-3 text-center">
                <p className="font-display text-lg font-extrabold text-white">TBA</p>
                <p className="text-[11px] text-[#94A3B8]">Prize Pool</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
