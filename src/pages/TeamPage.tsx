import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { eventsData } from "@/data/events";
import { teamData } from "@/data/team";
import { TeamConvergence } from "@/components/team/convergence/TeamConvergence";
import { PrismCarousel } from "@/components/team/PrismCarousel";
import { CardSpread, type SpreadCardItem } from "@/components/team/CardSpread";

gsap.registerPlugin(ScrollTrigger);

interface TeamEntry {
  id: string;
  name: string;
  role: string;
  subtitle: string;
  photoUrl?: string;
  phone?: string;
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div data-team-heading className="mb-8 flex flex-col items-center text-center">
      {subtitle ? (
        <span className="font-mono-hud text-[10px] font-semibold tracking-[0.26em] text-[#6EE7B7] uppercase">
          {subtitle}
        </span>
      ) : null}
      <h2 className="mt-1 font-display text-2xl font-bold tracking-[0.12em] text-[#F2ECE1] uppercase drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-3xl">
        {title}
      </h2>
      <div aria-hidden="true" className="mt-3 flex w-full max-w-xs items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4B074]/75" />
        <span className="text-xs text-[#D4B074]">✦ ✶ ✦</span>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4B074]/75" />
      </div>
    </div>
  );
}

function TeamArchCard({ member, compact = false }: { member: TeamEntry; compact?: boolean }) {
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <article
      data-team-card
      className={`group relative mx-auto w-full transition-transform duration-300 hover:-translate-y-1.5 ${
        compact ? "max-w-[270px]" : "max-w-[330px]"
      }`}
    >
      <div className="relative aspect-[725/896] w-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.78)]">
        {/* Portrait clipped cleanly inside the carved stone arch opening */}
        <div
          className="absolute overflow-hidden bg-[#12191c]"
          style={{
            left: "20.5%",
            top: "14.5%",
            width: "59%",
            height: "66%",
            borderRadius: "50% 50% 0 0 / 56% 56% 0 0",
          }}
        >
          {member.photoUrl ? (
            <img
              src={member.photoUrl}
              alt={member.name}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#1d2b2e_0%,#0e1416_100%)] text-[#D4B074]">
              <span
                className={`font-display font-bold tracking-widest opacity-85 ${
                  compact ? "text-3xl" : "text-5xl"
                }`}
              >
                {initials}
              </span>
              <span className="mt-1.5 px-2 text-center font-mono-hud text-[9px] font-semibold tracking-[0.16em] text-[#6EE7B7]/80 uppercase">
                {member.subtitle}
              </span>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: "inset 0 0 22px rgba(0,0,0,0.55)",
            }}
          />
        </div>

        {/* Ornate runic stone arch & bronze nameplate PNG overlay */}
        <img
          src="/brand/team-arch-frame.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
        />

        {/* Name & role centered strictly inside the flat stone plaque (y=85.5%..94.5%) */}
        <div
          className="absolute flex flex-col items-center justify-center px-1.5 text-center"
          style={{
            left: "12%",
            right: "12%",
            top: "85.5%",
            bottom: "5.5%",
          }}
        >
          <p
            className={`w-full overflow-hidden text-ellipsis whitespace-nowrap py-[1px] font-display font-bold tracking-wide text-[#F2ECE1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${
              compact ? "text-[11px] leading-[1.2] sm:text-[12px]" : "text-[13.5px] leading-[1.2] sm:text-[15.5px]"
            }`}
            title={member.name}
          >
            {member.name}
          </p>
          <p
            className={`mt-0.5 w-full overflow-hidden text-ellipsis whitespace-nowrap font-mono-hud font-semibold tracking-[0.08em] text-[#D4B074] uppercase ${
              compact ? "text-[7.5px] leading-[1.2] sm:text-[8px]" : "text-[8.5px] leading-[1.2] sm:text-[9px]"
            }`}
            title={
              member.subtitle && member.subtitle !== member.role
                ? `${member.role} · ${member.subtitle}`
                : member.role
            }
          >
            {member.role}
            {member.subtitle && member.subtitle !== member.role ? ` · ${member.subtitle}` : ""}
          </p>
        </div>
      </div>
    </article>
  );
}

function CleanTeamCard({ member, compact = false }: { member: TeamEntry; compact?: boolean }) {
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <article
      className={`group relative mx-auto w-full ${
        compact ? "max-w-[240px]" : "max-w-[290px]"
      }`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#0b1316] shadow-[0_22px_52px_rgba(0,0,0,0.82)]">
        {member.photoUrl ? (
          <img
            src={member.photoUrl}
            alt={member.name}
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#1d2b2e_0%,#0a1114_100%)] text-[#D4B074]">
            <span
              className={`font-display font-bold tracking-widest opacity-85 ${
                compact ? "text-3xl" : "text-5xl"
              }`}
            >
              {initials}
            </span>
            <span className="mt-1.5 px-3 text-center font-mono-hud text-[9.5px] font-semibold tracking-[0.16em] text-[#6EE7B7]/80 uppercase">
              {member.subtitle}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
        />
      </div>

      <div className="mt-3 px-1 text-center">
        <p
          className={`break-words leading-snug font-display font-bold tracking-wide text-[#F2ECE1] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
            compact ? "text-sm" : "text-base sm:text-lg"
          }`}
        >
          {member.name}
        </p>
        <p
          className={`mt-0.5 break-words leading-relaxed font-mono-hud font-semibold tracking-[0.12em] text-[#D4B074] uppercase ${
            compact ? "text-[9px]" : "text-[10px] sm:text-[11px]"
          }`}
        >
          <span>{member.role}</span>
          {member.subtitle && member.subtitle !== member.role ? (
            <span className="block text-[#A1D0B5]">{member.subtitle}</span>
          ) : null}
        </p>
      </div>
    </article>
  );
}

function CrewPrismCard({ member, isActive }: { member: TeamEntry; isActive: boolean }) {
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-2xl border bg-[#091216] transition-colors duration-300 ${
        isActive
          ? "border-[#D4B074]/80 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_24px_rgba(212,176,116,0.22)]"
          : "border-[#A1D0B5]/25"
      }`}
    >
      {member.photoUrl ? (
        <img
          src={member.photoUrl}
          alt={member.name}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#192a30_0%,#081014_100%)] text-[#D4B074]">
          <span className="font-display text-4xl font-bold tracking-widest opacity-85">
            {initials}
          </span>
        </div>
      )}

      {/* Subtle inner metallic ring + bottom vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6px] rounded-[11px] border border-[#D4B074]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
      />

      {/* Corner filigree accents on active card */}
      {isActive ? (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t-2 border-l-2 border-[#FFD580]/85" />
          <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t-2 border-r-2 border-[#FFD580]/85" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#6EE7B7]/85" />
          <span aria-hidden="true" className="pointer-events-none absolute right-2.5 bottom-2.5 h-3 w-3 border-r-2 border-b-2 border-[#6EE7B7]/85" />
        </>
      ) : null}
    </div>
  );
}

export function TeamPage() {
  const mainRef = useRef<HTMLElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const spreadSectionRef = useRef<HTMLElement | null>(null);
  const valkyriesContainerRef = useRef<HTMLDivElement | null>(null);
  const rosterStageRef = useRef<HTMLElement | null>(null);
  const studentLayerRef = useRef<HTMLDivElement | null>(null);
  const facultyLayerRef = useRef<HTMLDivElement | null>(null);
  const crewLayerRef = useRef<HTMLDivElement | null>(null);
  const [convergenceReady, setConvergenceReady] = useState(false);
  const crewActiveRef = useRef(false);
  const [crewActive, setCrewActive] = useState(false);

  const handleConvergenceReady = useCallback(() => {
    setConvergenceReady(true);
  }, []);

  const handleSkipToTeam = useCallback(() => {
    document.getElementById("team-roster")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!convergenceReady) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setCrewActive(true);
      valkyriesContainerRef.current?.style.setProperty("--spread", "1");
      return;
    }
    if (!mainRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Fixed temple pillars background slow depth drift
      gsap.fromTo(
        bgParallaxRef.current,
        { yPercent: -2, scale: 1.12 },
        {
          yPercent: 2,
          scale: 1.12,
          ease: "none",
          scrollTrigger: {
            trigger: mainRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            refreshPriority: 0,
          },
        }
      );

      // 2. Pinned The Valkyries Card Spread (stops collapsed -> slowly expands on scroll -> holds expanded -> scrolls to Student Coordinators)
      if (spreadSectionRef.current) {
        valkyriesContainerRef.current?.style.setProperty("--spread", "0");
        ScrollTrigger.create({
          id: "gaja-qa",
          trigger: spreadSectionRef.current,
          start: "top top",
          end: "+=1100",
          pin: true,
          pinSpacing: true,
          scrub: true,
          refreshPriority: 0,
          onUpdate: (self) => {
            const raw = Math.min(1, Math.max(0, (self.progress - 0.12) / 0.53));
            const eased = raw * raw * (3 - 2 * raw);
            valkyriesContainerRef.current?.style.setProperty("--spread", eased.toFixed(4));
          },
        });
      }

      // 3. Pinned 3D Z-flythrough stage: Student Coordinators -> Faculty Coordinators -> TRACES'27 Crew Coordinators
      if (
        rosterStageRef.current &&
        studentLayerRef.current &&
        facultyLayerRef.current &&
        crewLayerRef.current
      ) {
        gsap.set(studentLayerRef.current, {
          scale: 1,
          opacity: 1,
          force3D: true,
        });
        gsap.set([facultyLayerRef.current, crewLayerRef.current], {
          scale: 0.15,
          opacity: 0,
          force3D: true,
        });
        gsap.set(crewLayerRef.current, { pointerEvents: "none" });

        const flyTl = gsap.timeline({
          scrollTrigger: {
            id: "gaja-crew",
            trigger: rosterStageRef.current,
            start: "top top",
            end: () => "+=" + Math.round(window.innerHeight * 2.2),
            pin: true,
            pinSpacing: true,
            scrub: true,
            refreshPriority: 0,
            onUpdate: (self) => {
              const isCrew = self.progress >= 0.68;
              if (crewLayerRef.current) {
                crewLayerRef.current.style.pointerEvents = isCrew ? "auto" : "none";
              }
              if (isCrew !== crewActiveRef.current) {
                crewActiveRef.current = isCrew;
                setCrewActive(isCrew);
              }
            },
          },
        });

        // Student Coordinators: hold -> pure Z-zoom past viewer
        flyTl
          .to({}, { duration: 0.45 }, 0)
          .to(
            studentLayerRef.current,
            { scale: 12, duration: 1.25, ease: "power3.in", force3D: true },
            0.45
          )
          .set(studentLayerRef.current, { autoAlpha: 0 }, 1.72)

          // Faculty Coordinators: emerge smoothly from distance -> hold -> pure Z-zoom past viewer
          .to(
            facultyLayerRef.current,
            { opacity: 1, duration: 0.75, ease: "power1.inOut" },
            0.5
          )
          .to(
            facultyLayerRef.current,
            { scale: 1, duration: 1.4, ease: "power2.out", force3D: true },
            0.5
          )
          .to({}, { duration: 0.55 }, 1.9)
          .to(
            facultyLayerRef.current,
            { scale: 12, duration: 1.25, ease: "power3.in", force3D: true },
            2.45
          )
          .set(facultyLayerRef.current, { autoAlpha: 0 }, 3.72)

          // TRACES'27 Crew Coordinators (PrismCarousel): emerge smoothly from distance -> rest at bottom
          .to(
            crewLayerRef.current,
            { opacity: 1, duration: 0.75, ease: "power1.inOut" },
            2.5
          )
          .to(
            crewLayerRef.current,
            { scale: 1, duration: 1.4, ease: "power2.out", force3D: true },
            2.5
          );
      }
    }, mainRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    const rafRefresh = window.setTimeout(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }, 120);
    return () => {
      window.clearTimeout(rafRefresh);
      ctx.revert();
    };
  }, [convergenceReady]);

  const { studentCoords, facultyCoords, missionCoords } = useMemo(() => {
    const students: TeamEntry[] = teamData
      .filter((m) => m.group === "Students in Charge")
      .map((m) => ({
        id: m.id,
        name: m.name,
        role: "Student Coordinator",
        subtitle: BRAND.orgHostShort,
        photoUrl: m.photoUrl,
      }));

    const faculty: TeamEntry[] = teamData
      .filter((m) => m.group === "Faculty Coordinators")
      .map((m) => ({
        id: m.id,
        name: m.name,
        role: "Faculty Coordinator",
        subtitle: BRAND.org,
        photoUrl: m.photoUrl,
      }));

    // Collect all unique event coordinators (with photos & names), keeping phone if present
    const coordMap = new Map<string, TeamEntry>();
    for (const ev of eventsData) {
      for (const coord of ev.coordinators) {
        const key = (coord.photoUrl ?? coord.name).toLowerCase();
        const existing = coordMap.get(key);
        if (!existing) {
          coordMap.set(key, {
            id: `coord-${key}`,
            name: coord.name,
            role: ev.title,
            subtitle: ev.club ? `${ev.club} Club` : "Coordinator",
            photoUrl: coord.photoUrl,
            phone: coord.phone,
          });
        } else if (!existing.phone && coord.phone) {
          existing.phone = coord.phone;
        }
      }
    }

    return {
      studentCoords: students,
      facultyCoords: faculty,
      missionCoords: Array.from(coordMap.values()),
    };
  }, []);

  return (
    <main ref={mainRef} className="relative min-h-[100dvh] w-full overflow-x-clip">
      {/* Fixed ancient temple pillars background with gentle scroll parallax */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none fixed -z-10 bg-cover bg-center bg-no-repeat will-change-transform"
        style={{
          backgroundImage: "url('/brand/team-bg.jpg')",
          top: "-8vh",
          bottom: "-8vh",
          left: 0,
          right: 0,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 40%, rgba(10,16,18,0.18) 0%, rgba(6,10,12,0.58) 100%)",
        }}
      />

      {/* The Convergence — Ajay × Gokul motion-comic story (before #team-roster) */}
      <TeamConvergence onReady={handleConvergenceReady} onSkipToTeam={handleSkipToTeam} />

      <div
        id="team-roster"
        className="relative z-10 mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col px-4 sm:px-8"
      >
        {/* 0. Card Spread — full-screen pinned section right after The Mortals Behind the Myth */}
        <section
          ref={spreadSectionRef}
          aria-label="The Valkyries — QA & Testing"
          className="flex min-h-[100dvh] flex-col items-center justify-center py-12"
        >
          <SectionHeading title="The Valkyries" subtitle="QA & Testing · Masters of Validation" />
          <CardSpread
            containerRef={valkyriesContainerRef}
            cards={
              [
                {
                  id: "spread-left",
                  src: "/assets/team-convergence/valkyrie-deviga.jpg",
                  alt: "Deviga — QA & Testing",
                  tag: "QA & Testing",
                  title: "Deviga",
                },
                {
                  id: "spread-valkyries",
                  src: "/assets/team-convergence/valkyries-center.jpg",
                  alt: "The Valkyries — Vigilance",
                  tag: "VIGILANCE",
                  title: "THE VALKYRIES",
                },
                {
                  id: "spread-right",
                  src: "/assets/team-convergence/valkyrie-dhanushya.jpg",
                  alt: "Dhanushya — QA & Testing",
                  tag: "QA & Testing",
                  title: "Dhanushya",
                },
              ] satisfies SpreadCardItem[]
            }
          />
        </section>
        {/* Pinned 3D Z-Flythrough Stage: Student -> Faculty -> Crew Coordinators */}
        <section
          ref={rosterStageRef}
          aria-label="Coordinators Showcase"
          className="relative ml-[calc(50%-50vw)] h-[100dvh] w-screen overflow-hidden motion-reduce:h-auto"
        >
          {/* Layer 1: Student Coordinators */}
          <div
            ref={studentLayerRef}
            data-tour-chapter="2"
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-4 sm:px-8 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Student Coordinators" subtitle="Students in Charge" />
            <div className="mx-auto grid w-full max-w-4xl grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 sm:gap-20">
              {studentCoords.map((member) => (
                <CleanTeamCard key={member.id} member={member} />
              ))}
            </div>
          </div>

          {/* Layer 2: Faculty Coordinators */}
          <div
            ref={facultyLayerRef}
            data-tour-chapter="3"
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-8 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Faculty Coordinators" subtitle={BRAND.org} />
            <div className="mx-auto grid w-full max-w-4xl grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 sm:gap-20">
              {facultyCoords.map((member) => (
                <CleanTeamCard key={member.id} member={member} />
              ))}
            </div>
          </div>

          {/* Layer 3: TRACES'27 Crew Coordinators (Prism Carousel) */}
          <div
            ref={crewLayerRef}
            data-tour-chapter="4"
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center pt-6 pb-20 motion-reduce:relative motion-reduce:min-h-dvh motion-reduce:pointer-events-auto"
          >
            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
              <SectionHeading title="Coordinators" subtitle="TRACES’27 Crew" />
            </div>
            <div className="relative z-10 w-full">
              <PrismCarousel
                items={missionCoords}
                active={crewActive}
                renderItem={(member, isActive) => (
                  <CrewPrismCard member={member} isActive={isActive} />
                )}
                renderCaption={(member) => (
                  <>
                    <p className="font-display text-lg font-bold tracking-wide text-[#F2ECE1] sm:text-xl">
                      {member.name}
                    </p>
                    <p className="mt-0.5 font-mono-hud text-[11px] font-semibold tracking-[0.12em] text-[#D4B074] uppercase">
                      {member.role}
                      {member.subtitle && member.subtitle !== member.role
                        ? ` · ${member.subtitle}`
                        : ""}
                    </p>
                  </>
                )}
              />
            </div>

            {/* Bottom TRACES'27 Watermark flush at the bottom with smooth dark fade and no top cutoff */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex items-end justify-center overflow-x-clip pt-12"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(4, 8, 10, 0) 0%, rgba(5, 9, 10, 0.55) 40%, rgba(5, 8, 8, 0.88) 76%, #040606 100%)",
              }}
            >
              <span className="translate-y-[10%] select-none px-2 text-center font-display text-[clamp(2.25rem,13.5vw,10.5rem)] leading-none font-black tracking-[0.04em] whitespace-nowrap uppercase bg-gradient-to-b from-white/[0.11] via-white/[0.05] to-white/[0.01] bg-clip-text text-transparent">
                TRACES’27
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
