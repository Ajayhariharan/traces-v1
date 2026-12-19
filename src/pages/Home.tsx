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
      {/* Full-viewport Logo Intro (locked 16:9 stage: background < TRACES logo < mountain foreground) */}
      <section
        aria-label={`${BRAND.name} logo`}
        style={{ backgroundColor: "#060914" }}
        className="relative min-h-[100dvh] w-full overflow-hidden"
      >
        <div
          style={{
            width: "max(100%, 177.7778dvh)",
            height: "max(100%, 56.25vw)",
          }}
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 select-none"
        >
          {/* Back Layer: Starry Night Sky & Clouds (1344x756) */}
          <img
            src={siteConfig.logos.heroBg}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 z-0 h-full w-full object-fill brightness-[1.12]"
          />

          {/* Middle Layer: Animated TRACES Logo tone-matched behind mountain ridge */}
          <div
            style={{
              bottom: "43.5%",
              width: "min(64%, 92vw)",
              filter: "brightness(0.76) saturate(0.78) contrast(0.95)",
            }}
            className="absolute left-1/2 z-10 -translate-x-1/2"
          >
            <TracesLogoAssembly fillContainer />
          </div>

          {/* Front Layer: Pixel-aligned Mountain Ridge Cutout (1344x756) */}
          <img
            src={siteConfig.logos.mountainFg}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 z-20 h-full w-full object-fill brightness-[1.08]"
          />

          {/* Pedestal Layer: Transparent Stone Altar & Shards centered below the logo */}
          <img
            src={siteConfig.logos.stoneFg}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 z-[25] h-full w-full object-fill brightness-[1.10]"
          />
        </div>

        <div
          aria-hidden="true"
          style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28"
        />
      </section>

      <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pt-24 pb-20 sm:px-8 sm:pt-28">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center text-center">
          {/* Heading & Subtitle */}
          <h1 className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl md:text-[1.75rem] md:whitespace-nowrap lg:text-[2.35rem] xl:text-[2.85rem]">
            {BRAND.name} — {siteConfig.descriptor}
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px] md:text-xs md:whitespace-nowrap lg:text-sm xl:text-[15px]">
            {siteConfig.subtitle} · {siteConfig.tagline}.
            <span className="ml-1.5 italic text-[#C99A3E]">“{siteConfig.motto}”</span>
          </p>

          {/* Key Details */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2">
              <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" />
              {siteConfig.dates.display}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2">
              <MapPin className="h-3.5 w-3.5 text-[#C99A3E]" />
              {siteConfig.venueFull}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C99A3E]/45 bg-[#C99A3E]/10 px-3.5 py-2 font-semibold text-[#C99A3E]">
              {REGISTRATION_FEE_DISPLAY} · All Events
            </span>
          </div>

          {/* Primary Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn-assemble inline-flex h-11 items-center gap-2 rounded-lg px-6 text-xs font-semibold text-white sm:text-sm"
            >
              <span>Register Now</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 text-xs font-semibold text-white transition-colors hover:border-[#C99A3E] sm:text-sm"
            >
              <LogIn className="h-4 w-4 text-[#60A5FA]" />
              <span>{participant ? `My Home (${participant.participantId})` : "Participant Login"}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigatePage("events")}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#C99A3E]/45 px-5 text-xs font-semibold text-[#C99A3E] transition-colors hover:bg-[#C99A3E]/10 sm:text-sm"
            >
              <span>Explore Events</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Live Countdown */}
          <div className="mt-9 flex flex-col items-center gap-3">
            <p className="font-mono-hud text-[11px] font-semibold tracking-[0.2em] text-[#C99A3E] uppercase">
              Countdown to Inauguration
            </p>
            <Countdown
              targetIso={siteConfig.dates.startIso}
              endIso={siteConfig.dates.endIso}
            />
          </div>

          <p className="mt-5 font-mono-hud text-[11px] text-[#94A3B8]">
            {closed ? (
              <>
                Registrations Closed ({siteConfig.registrationDeadline.display})
              </>
            ) : (
              <>
                Deadline: <strong className="text-[#C99A3E]">{siteConfig.registrationDeadline.display}</strong>{" "}
                ({daysLeftToDeadline} {daysLeftToDeadline === 1 ? "day" : "days"} left)
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleScrollToCountdown}
          aria-label="Scroll down to highlights"
          className="absolute bottom-6 left-1/2 inline-flex -translate-x-1/2 flex-col items-center gap-0.5 text-[11px] font-medium tracking-wider text-[#94A3B8] uppercase transition-colors hover:text-[#C99A3E]"
        >
          <span>Highlights</span>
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

      {/* Fest Key Highlights Band */}
      <section
        id="countdown-section"
        aria-labelledby="highlights-heading"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--border-color)",
        }}
        className="relative z-10 scroll-mt-24 border-b py-14 pb-24 sm:scroll-mt-28 sm:py-16 sm:pb-24"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 text-center lg:col-span-5 lg:text-left">
            <p className="font-mono-hud text-xs font-bold tracking-[0.2em] text-[#C99A3E] uppercase">
              Festival Highlights
            </p>
            <h2
              id="highlights-heading"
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

          <div className="flex flex-col items-center lg:col-span-7 lg:items-end">
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="hud-panel rounded-xl px-3.5 py-4 text-center">
                <p className="font-display text-lg font-extrabold text-[#C99A3E]">2 Days</p>
                <p className="text-[11px] text-[#94A3B8]">Intercollegiate</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-4 text-center">
                <p className="font-display text-lg font-extrabold text-white">
                  {siteConfig.categories.length} Clusters
                </p>
                <p className="text-[11px] text-[#94A3B8]">{CLUB_NAMES.length} Clubs</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-4 text-center">
                <p className="font-display text-lg font-extrabold text-[#60A5FA]">
                  {eventsData.length}
                </p>
                <p className="text-[11px] text-[#94A3B8]">Competitions</p>
              </div>
              <div className="hud-panel rounded-xl px-3.5 py-4 text-center">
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
