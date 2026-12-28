import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { eventsData } from "@/data/events";
import { teamData } from "@/data/team";
import { TeamConvergence } from "@/components/team/convergence/TeamConvergence";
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

function TracesWatermark({
  watermarkRef,
}: {
  watermarkRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={watermarkRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] flex items-end justify-center overflow-x-clip transition-opacity duration-300"
    >
      <span className="translate-y-[10%] select-none px-2 text-center font-display text-[clamp(2.25rem,13.5vw,10.5rem)] leading-none font-black tracking-[0.04em] whitespace-nowrap uppercase bg-gradient-to-b from-white/[0.11] via-white/[0.05] to-white/[0.01] bg-clip-text text-transparent">
        TRACES’27
      </span>
    </div>
  );
}

export function TeamPage() {
  const mainRef = useRef<HTMLElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const spreadSectionRef = useRef<HTMLElement | null>(null);
  const devsContainerRef = useRef<HTMLDivElement | null>(null);
  const valkyriesContainerRef = useRef<HTMLDivElement | null>(null);
  const rosterStageRef = useRef<HTMLElement | null>(null);
  const studentLayerRef = useRef<HTMLDivElement | null>(null);
  const facultyLayerRef = useRef<HTMLDivElement | null>(null);
  const eventLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const [convergenceReady, setConvergenceReady] = useState(false);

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
      spreadSectionRef.current?.style.setProperty("--flip", "1");
      spreadSectionRef.current?.style.setProperty("--flipped", "1");
      devsContainerRef.current?.style.setProperty("--spread", "1");
      valkyriesContainerRef.current?.style.setProperty("--spread", "1");
      if (watermarkRef.current) watermarkRef.current.style.opacity = "1";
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

      if (spreadSectionRef.current) {
        ScrollTrigger.create({
          trigger: spreadSectionRef.current,
          start: "top 65%",
          onEnter: () => {
            if (watermarkRef.current) watermarkRef.current.style.opacity = "1";
          },
          onLeaveBack: () => {
            if (watermarkRef.current) watermarkRef.current.style.opacity = "0";
          },
        });
      }

      // 2. Pinned Unified Web Devs -> Flip -> The Valkyries Card Spread
      //    0.00-0.06: hold collapsed | 0.06-0.20: Web Devs expand | 0.20-0.26: hold | 0.26-0.38: combine
      //    0.38-0.56: 3D flip center card to Valkyries
      //    0.56-0.72: Valkyries expand | 0.72-0.80: hold | 0.80-0.92: combine | 0.92-1.00: hold
      if (spreadSectionRef.current) {
        const stageEl = spreadSectionRef.current;
        const smooth = (a: number, b: number, p: number) => {
          const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        stageEl.style.setProperty("--flip", "0");
        stageEl.style.setProperty("--flipped", "0");
        devsContainerRef.current?.style.setProperty("--spread", "0");
        valkyriesContainerRef.current?.style.setProperty("--spread", "0");

        ScrollTrigger.create({
          id: "gaja-qa",
          trigger: stageEl,
          start: "top top",
          end: "+=2400",
          pin: true,
          pinSpacing: true,
          scrub: true,
          refreshPriority: 0,
          onUpdate: (self) => {
            const p = self.progress;
            const devsSpread =
              p < 0.26 ? smooth(0.06, 0.20, p) : 1 - smooth(0.26, 0.38, p);
            const flip = smooth(0.38, 0.56, p);
            const valkSpread =
              p < 0.80 ? smooth(0.56, 0.72, p) : 1 - smooth(0.80, 0.92, p);

            devsContainerRef.current?.style.setProperty("--spread", devsSpread.toFixed(4));
            valkyriesContainerRef.current?.style.setProperty("--spread", valkSpread.toFixed(4));
            stageEl.style.setProperty("--flip", flip.toFixed(4));
            stageEl.style.setProperty("--flipped", flip >= 0.5 ? "1" : "0");
          },
        });
      }

      // 3. Pinned 3D Z-flythrough stage: Student Coordinators -> Faculty Coordinators -> Event-wise Coordinators
      const eventEls = eventLayerRefs.current.slice(0, eventGroups.length).filter(Boolean) as HTMLDivElement[];
      if (
        rosterStageRef.current &&
        studentLayerRef.current &&
        facultyLayerRef.current &&
        eventEls.length > 0
      ) {
        gsap.set(studentLayerRef.current, {
          scale: 1,
          opacity: 1,
          force3D: true,
        });
        gsap.set(facultyLayerRef.current, {
          scale: 0.15,
          opacity: 0,
          force3D: true,
        });
        gsap.set(eventEls, {
          scale: 0.15,
          opacity: 0,
          autoAlpha: 0,
          force3D: true,
        });

        const flyTl = gsap.timeline({
          scrollTrigger: {
            id: "gaja-crew",
            trigger: rosterStageRef.current,
            start: "top top",
            end: () => "+=" + Math.round(window.innerHeight * (2.2 + eventEls.length * 0.9)),
            pin: true,
            pinSpacing: true,
            scrub: true,
            refreshPriority: 0,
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
          .set(facultyLayerRef.current, { autoAlpha: 0 }, 3.72);

        // Event-wise Coordinators: emerge from distance -> hold -> split out to both sides (last rests cleanly)
        eventEls.forEach((el, idx) => {
          const start = 2.5 + idx * 2.0;
          const isLast = idx === eventEls.length - 1;
          const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-coord-card]"));
          const heading = el.querySelector<HTMLElement>("[data-team-heading]");

          flyTl
            .set(el, { autoAlpha: 1 }, start)
            .to(el, { opacity: 1, duration: 0.75, ease: "power1.inOut" }, start)
            .to(el, { scale: 1, duration: 1.4, ease: "power2.out", force3D: true }, start);

          if (!isLast) {
            const exitAt = start + 1.95;
            const splitDist = typeof window !== "undefined" ? Math.max(420, window.innerWidth * 0.62) : 680;
            flyTl.to({}, { duration: 0.55 }, start + 1.4);

            if (heading) {
              flyTl.to(
                heading,
                { y: -40, opacity: 0, duration: 0.85, ease: "power2.in", force3D: true },
                exitAt
              );
            }

            const mid = (cards.length - 1) / 2;
            cards.forEach((card, cIdx) => {
              const rel = cIdx - mid;
              if (Math.abs(rel) < 0.01) {
                flyTl.to(
                  card,
                  { y: -85, scale: 0.84, opacity: 0, duration: 1.0, ease: "power2.in", force3D: true },
                  exitAt
                );
              } else {
                const dir = rel < 0 ? -1 : 1;
                flyTl.to(
                  card,
                  {
                    x: dir * splitDist,
                    rotate: dir * 10,
                    opacity: 0,
                    duration: 1.15,
                    ease: "power2.in",
                    force3D: true,
                  },
                  exitAt
                );
              }
            });

            flyTl.set(el, { autoAlpha: 0 }, exitAt + 1.18);
          } else {
            flyTl.to({}, { duration: 0.4 }, start + 1.4);
          }
        });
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

  const { studentCoords, facultyCoords, eventGroups } = useMemo(() => {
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

    const groups = eventsData
      .filter((ev) => ev.coordinators.length > 0)
      .map((ev) => ({
        slug: ev.slug,
        title: ev.title,
        club: ev.club ? `${ev.club} Club` : "TRACES’27 Crew",
        members: ev.coordinators.map((coord, idx) => ({
          id: `${ev.slug}-${idx}-${coord.name}`,
          name: coord.name,
          role: ev.title,
          subtitle: ev.club ? `${ev.club} Club` : "Coordinator",
          photoUrl: coord.photoUrl,
          phone: coord.phone,
        })),
      }));

    return {
      studentCoords: students,
      facultyCoords: faculty,
      eventGroups: groups,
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

      {/* Fixed TRACES'27 watermark across Web Devs, Valkyries & Coordinators */}
      <TracesWatermark watermarkRef={watermarkRef} />

      <div
        id="team-roster"
        className="relative z-10 mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col px-4 sm:px-8"
      >
        {/* 0. Unified Card Spread: Web Devs (expand -> combine) -> Flip -> The Valkyries (expand -> combine) */}
        <section
          ref={spreadSectionRef}
          aria-label="Web Devs & The Valkyries"
          style={{ perspective: "1200px" }}
          className="relative flex min-h-[100dvh] flex-col items-center justify-center py-12"
        >
          {/* Cross-fading Section Heading */}
          <div className="relative z-10 w-full">
            <div style={{ opacity: "calc(1 - var(--flipped, 0))" }} className="transition-opacity duration-150">
              <SectionHeading title="Web Devs" subtitle="The Mortals Behind the Myth" />
            </div>
            <div
              style={{ opacity: "var(--flipped, 0)" }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-150"
            >
              <SectionHeading title="The Valkyries" subtitle="QA & Testing · Masters of Validation" />
            </div>
          </div>

          {/* 3D Flip Stage holding both decks */}
          <div className="relative z-10 w-full">
            {/* Front face: Web Devs */}
            <div
              style={{
                transform: "rotateY(calc(var(--flip, 0) * 180deg))",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: "calc(1 - var(--flipped, 0))",
                pointerEvents: "none",
              }}
              className="w-full will-change-transform"
            >
              <CardSpread
                containerRef={devsContainerRef}
                ariaLabel="Web Devs — Ajay & Gokul"
                cards={
                  [
                    {
                      id: "devs-ajay",
                      src: "/assets/creators/ajay-card.jpg",
                      alt: "Ajay — Web Developer",
                      tag: "Web Developer",
                      title: "Ajay",
                    },
                    {
                      id: "devs-center",
                      src: "/assets/team-convergence/scene-brotherhood.jpg",
                      alt: "Web Devs — Ajay & Gokul",
                      tag: "The Architects",
                      title: "WEB DEVS",
                      imgClassName: "h-full w-full scale-[1.72] object-cover object-center",
                      overlayClassName: "bg-gradient-to-t from-black/35 via-transparent to-transparent",
                    },
                    {
                      id: "devs-gokul",
                      alt: "Gokul — Web Developer",
                      tag: "Web Developer",
                      title: "Gokul",
                    },
                  ] satisfies SpreadCardItem[]
                }
              />
            </div>

            {/* Back face: The Valkyries */}
            <div
              style={{
                transform: "rotateY(calc(-180deg + var(--flip, 0) * 180deg))",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: "var(--flipped, 0)",
                pointerEvents: "none",
              }}
              className="absolute inset-0 w-full will-change-transform"
            >
              <CardSpread
                containerRef={valkyriesContainerRef}
                ariaLabel="The Valkyries — QA & Testing"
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
            </div>
          </div>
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
            <div className="mx-auto flex w-full max-w-5xl flex-nowrap items-start justify-center gap-3 sm:gap-10">
              {studentCoords.map((member) => (
                <div key={member.id} className="w-[calc((100%-1.5rem)/3)] min-w-0 max-w-[240px]">
                  <CleanTeamCard member={member} compact={studentCoords.length >= 3} />
                </div>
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

          {/* Layer 3+: Event-wise Crew Coordinators (single-row layout, split to both sides on exit) */}
          {eventGroups.map((group, idx) => {
            const count = group.members.length;
            const cardSizeClass =
              count >= 5
                ? "w-[calc((100%-2.5rem)/5)] min-w-0 max-w-[165px]"
                : count === 4
                  ? "w-[calc((100%-2.25rem)/4)] min-w-0 max-w-[205px]"
                  : count === 3
                    ? "w-[calc((100%-1.5rem)/3)] min-w-0 max-w-[240px]"
                    : "w-[220px] sm:w-[275px]";

            return (
              <div
                key={group.slug}
                ref={(el) => {
                  eventLayerRefs.current[idx] = el;
                }}
                data-tour-chapter={idx === eventGroups.length - 1 ? "4" : undefined}
                style={{ zIndex: Math.max(1, 18 - idx) }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 pb-16 sm:px-8 motion-reduce:relative motion-reduce:min-h-dvh"
              >
                <SectionHeading
                  title={group.title}
                  subtitle={`${group.club} · Event Coordinators`}
                />
                <div className="mx-auto flex w-full max-w-6xl flex-nowrap items-start justify-center gap-2.5 sm:gap-5">
                  {group.members.map((member) => (
                    <div
                      key={member.id}
                      data-coord-card
                      className={`${cardSizeClass} shrink-0 will-change-transform`}
                    >
                      <CleanTeamCard member={member} compact={count >= 3} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

        </section>
      </div>
    </main>
  );
}
