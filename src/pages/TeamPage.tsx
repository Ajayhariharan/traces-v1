import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { eventsData } from "@/data/events";
import { teamData } from "@/data/team";
import { CardSpread, type SpreadCardItem } from "@/components/team/CardSpread";
import { CleanTeamCard, type TeamEntry } from "@/components/team/CleanTeamCard";
import { TracesWordmark } from "@/components/brand/TracesWordmark";

gsap.registerPlugin(ScrollTrigger);

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div data-team-heading className="mb-3 flex flex-col items-center text-center sm:mb-8">
      {subtitle ? (
        <span className="font-mono-hud text-[9px] font-semibold tracking-[0.22em] text-[#6EE7B7] uppercase sm:text-[10px] sm:tracking-[0.26em]">
          {subtitle}
        </span>
      ) : null}
      <h2 className="mt-0.5 font-display text-lg font-bold tracking-[0.1em] text-[#F2ECE1] uppercase drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:mt-1 sm:text-3xl sm:tracking-[0.12em]">
        {title}
      </h2>
      <div aria-hidden="true" className="mt-1.5 flex w-full max-w-[200px] items-center gap-2 sm:mt-3 sm:max-w-xs sm:gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4B074]/75" />
        <span className="text-[10px] text-[#D4B074] sm:text-xs">✦ ✶ ✦</span>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4B074]/75" />
      </div>
    </div>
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
      style={{ opacity: 1 }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] flex items-end justify-center overflow-x-clip transition-opacity duration-300"
    >
      <TracesWordmark className="w-[min(96vw,1080px)] translate-y-[10%]" />
    </div>
  );
}

export function TeamPage() {
  const mainRef = useRef<HTMLElement | null>(null);
  const leadershipStageRef = useRef<HTMLElement | null>(null);
  const principalLayerRef = useRef<HTMLDivElement | null>(null);
  const deansLayerRef = useRef<HTMLDivElement | null>(null);
  const facultyLayerRef = useRef<HTMLDivElement | null>(null);
  const studentLayerRef = useRef<HTMLDivElement | null>(null);
  const spreadSectionRef = useRef<HTMLElement | null>(null);
  const devsContainerRef = useRef<HTMLDivElement | null>(null);
  const valkyriesContainerRef = useRef<HTMLDivElement | null>(null);
  const eventsStageRef = useRef<HTMLElement | null>(null);
  const eventLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const watermarkRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      spreadSectionRef.current?.style.setProperty("--flip1", "1");
      spreadSectionRef.current?.style.setProperty("--flip2", "1");
      spreadSectionRef.current?.style.setProperty("--show-devs", "0");
      spreadSectionRef.current?.style.setProperty("--show-valk", "0");
      spreadSectionRef.current?.style.setProperty("--show-krishna", "1");
      devsContainerRef.current?.style.setProperty("--spread", "1");
      valkyriesContainerRef.current?.style.setProperty("--spread", "1");
      if (watermarkRef.current) watermarkRef.current.style.opacity = "1";
      return;
    }
    if (!mainRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Pinned 3D Z-flythrough Stage 1: Principal -> Dean & Associate Dean -> Faculty Coordinators -> Student Coordinators
      if (
        leadershipStageRef.current &&
        principalLayerRef.current &&
        deansLayerRef.current &&
        facultyLayerRef.current &&
        studentLayerRef.current
      ) {
        gsap.set(principalLayerRef.current, {
          y: "0vh",
          scale: 1,
          opacity: 1,
          autoAlpha: 1,
          force3D: true,
        });
        gsap.set([deansLayerRef.current, facultyLayerRef.current, studentLayerRef.current], {
          scale: 0.15,
          opacity: 0,
          autoAlpha: 0,
          force3D: true,
        });

        const leadTl = gsap.timeline({
          scrollTrigger: {
            id: "gaja-leadership",
            trigger: leadershipStageRef.current,
            start: "top top",
            end: () => "+=" + Math.round(window.innerHeight * 4.2),
            pin: true,
            pinSpacing: true,
            scrub: true,
            refreshPriority: 0,
          },
        });

        // Principal: hold -> move straight upwards (90°)
        leadTl
          .to({}, { duration: 0.5 }, 0)
          .fromTo(
            principalLayerRef.current,
            { y: "0vh", opacity: 1, autoAlpha: 1 },
            {
              y: "-120vh",
              opacity: 0,
              duration: 1.25,
              ease: "power2.in",
              force3D: true,
              immediateRender: false,
            },
            0.5
          )
          .set(principalLayerRef.current, { autoAlpha: 0 }, 1.77)

          // Dean & Associate Dean: emerge -> hold -> split left/right on mobile (zoom past on desktop)
          .set(deansLayerRef.current, { autoAlpha: 1 }, 0.55)
          .to(deansLayerRef.current, { opacity: 1, duration: 0.75, ease: "power1.inOut" }, 0.55)
          .to(
            deansLayerRef.current,
            { scale: 1, duration: 1.4, ease: "power2.out", force3D: true },
            0.55
          )
          .to({}, { duration: 0.55 }, 1.95);

        if (typeof window !== "undefined" && window.innerWidth < 640) {
          const deanCards = Array.from(
            deansLayerRef.current.querySelectorAll<HTMLElement>("[data-pair-card]")
          );
          const deanHeading = deansLayerRef.current.querySelector<HTMLElement>("[data-team-heading]");
          const splitX = Math.max(260, window.innerWidth * 0.9);
          if (deanHeading) {
            leadTl.to(deanHeading, { y: -36, opacity: 0, duration: 0.9, ease: "power2.in" }, 2.5);
          }
          deanCards.forEach((card, i) => {
            const dir = i === 0 ? -1 : 1;
            leadTl.to(
              card,
              { x: dir * splitX, rotate: dir * 8, opacity: 0, duration: 1.2, ease: "power2.in", force3D: true },
              2.5
            );
          });
        } else {
          leadTl.to(
            deansLayerRef.current,
            { scale: 12, duration: 1.25, ease: "power3.in", force3D: true },
            2.5
          );
        }

        leadTl
          .set(deansLayerRef.current, { autoAlpha: 0 }, 3.77)

          // Faculty Coordinators: emerge -> hold -> split left/right on mobile (zoom past on desktop)
          .set(facultyLayerRef.current, { autoAlpha: 1 }, 2.55)
          .to(facultyLayerRef.current, { opacity: 1, duration: 0.75, ease: "power1.inOut" }, 2.55)
          .to(
            facultyLayerRef.current,
            { scale: 1, duration: 1.4, ease: "power2.out", force3D: true },
            2.55
          )
          .to({}, { duration: 0.55 }, 3.95);

        if (typeof window !== "undefined" && window.innerWidth < 640) {
          const facCards = Array.from(
            facultyLayerRef.current.querySelectorAll<HTMLElement>("[data-pair-card]")
          );
          const facHeading = facultyLayerRef.current.querySelector<HTMLElement>("[data-team-heading]");
          const splitX = Math.max(260, window.innerWidth * 0.9);
          if (facHeading) {
            leadTl.to(facHeading, { y: -36, opacity: 0, duration: 0.9, ease: "power2.in" }, 4.5);
          }
          facCards.forEach((card, i) => {
            const dir = i === 0 ? -1 : 1;
            leadTl.to(
              card,
              { x: dir * splitX, rotate: dir * 8, opacity: 0, duration: 1.2, ease: "power2.in", force3D: true },
              4.5
            );
          });
        } else {
          leadTl.to(
            facultyLayerRef.current,
            { scale: 12, duration: 1.25, ease: "power3.in", force3D: true },
            4.5
          );
        }

        leadTl
          .set(facultyLayerRef.current, { autoAlpha: 0 }, 5.77)

          // Student Coordinators: emerge -> hold (then scroll continues into Web Devs)
          .set(studentLayerRef.current, { autoAlpha: 1 }, 4.55)
          .to(studentLayerRef.current, { opacity: 1, duration: 0.75, ease: "power1.inOut" }, 4.55)
          .to(
            studentLayerRef.current,
            { scale: 1, duration: 1.4, ease: "power2.out", force3D: true },
            4.55
          )
          .to({}, { duration: 0.65 }, 5.95);
      }

      // 3. Pinned Unified Web Devs -> Flip -> The Valkyries Card Spread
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
          end: "+=3400",
          pin: true,
          pinSpacing: true,
          scrub: true,
          refreshPriority: 0,
          onUpdate: (self) => {
            const p = self.progress;
            const devsSpread =
              p < 0.20 ? smooth(0.04, 0.14, p) : 1 - smooth(0.20, 0.28, p);
            const flip1 = smooth(0.28, 0.40, p);
            const valkSpread =
              p < 0.56 ? smooth(0.40, 0.50, p) : 1 - smooth(0.56, 0.64, p);
            const flip2 = smooth(0.64, 0.76, p);

            const showDevs = flip1 < 0.5 ? 1 : 0;
            const showValk = flip1 >= 0.5 && flip2 < 0.5 ? 1 : 0;
            const showKrishna = flip2 >= 0.5 ? 1 : 0;

            devsContainerRef.current?.style.setProperty("--spread", devsSpread.toFixed(4));
            valkyriesContainerRef.current?.style.setProperty("--spread", valkSpread.toFixed(4));
            stageEl.style.setProperty("--flip1", flip1.toFixed(4));
            stageEl.style.setProperty("--flip2", flip2.toFixed(4));
            stageEl.style.setProperty("--show-devs", String(showDevs));
            stageEl.style.setProperty("--show-valk", String(showValk));
            stageEl.style.setProperty("--show-krishna", String(showKrishna));
          },
        });
      }

      // 4. Pinned 3D Z-flythrough Stage 2: Event-wise Crew Coordinators
      const eventEls = eventLayerRefs.current.slice(0, eventGroups.length).filter(Boolean) as HTMLDivElement[];
      if (eventsStageRef.current && eventEls.length > 0) {
        gsap.set(eventEls[0], { scale: 1, opacity: 1, autoAlpha: 1, force3D: true });
        if (eventEls.length > 1) {
          gsap.set(eventEls.slice(1), {
            scale: 0.15,
            opacity: 0,
            autoAlpha: 0,
            force3D: true,
          });
        }

        const flyTl = gsap.timeline({
          scrollTrigger: {
            id: "gaja-crew",
            trigger: eventsStageRef.current,
            start: "top top",
            end: () =>
              "+=" + Math.round(window.innerHeight * Math.max(2.2, eventEls.length * 0.9 + 1.2)),
            pin: true,
            pinSpacing: true,
            scrub: true,
            refreshPriority: 0,
          },
        });

        // Event-wise Coordinators: emerge from distance -> hold -> split out to both sides (last rests cleanly)
        eventEls.forEach((el, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === eventEls.length - 1;
          const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-coord-card]"));
          const heading = el.querySelector<HTMLElement>("[data-team-heading]");
          const start = isFirst ? 0 : idx * 2.0 - 0.8;

          if (!isFirst) {
            flyTl
              .set(el, { autoAlpha: 1 }, start)
              .to(el, { opacity: 1, duration: 0.75, ease: "power1.inOut" }, start)
              .to(el, { scale: 1, duration: 1.4, ease: "power2.out", force3D: true }, start);
          } else {
            flyTl.to({}, { duration: 0.5 }, 0);
          }

          if (!isLast) {
            const exitAt = isFirst ? 0.55 : start + 1.95;
            const splitDist = typeof window !== "undefined" ? Math.max(420, window.innerWidth * 0.62) : 680;
            if (!isFirst) flyTl.to({}, { duration: 0.55 }, start + 1.4);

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
            const exitAt = isFirst ? 0.6 : start + 1.95;
            const splitDist = typeof window !== "undefined" ? Math.max(420, window.innerWidth * 0.62) : 680;
            if (!isFirst) flyTl.to({}, { duration: 0.55 }, start + 1.4);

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

            if (watermarkRef.current) {
              flyTl.to(
                watermarkRef.current,
                {
                  y: "-38vh",
                  scale: 1.04,
                  duration: 1.4,
                  ease: "power2.out",
                  force3D: true,
                },
                exitAt + 0.15
              );
            }
            flyTl.to({}, { duration: 0.7 }, exitAt + 1.55);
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
  }, []);

  const { principalEntry, deanEntries, studentCoords, facultyCoords, eventGroups } = useMemo(() => {
    const principal: TeamEntry[] = teamData
      .filter((m) => m.group === "Principal")
      .map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        subtitle: "Thiagarajar College of Engineering",
        photoUrl: m.photoUrl,
      }));

    const deans: TeamEntry[] = teamData
      .filter((m) => m.group === "Deans")
      .map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        subtitle: "Thiagarajar College of Engineering",
        photoUrl: m.photoUrl,
      }));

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
        subtitle: "Thiagarajar College of Engineering",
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
      principalEntry: principal[0],
      deanEntries: deans,
      studentCoords: students,
      facultyCoords: faculty,
      eventGroups: groups,
    };
  }, []);

  return (
    <main ref={mainRef} className="relative min-h-[100dvh] w-full overflow-x-clip bg-transparent">
      {/* Fixed TRACES'27 watermark across Web Devs, Valkyries & Coordinators */}
      <TracesWatermark watermarkRef={watermarkRef} />

      <div
        id="team-roster"
        className="relative z-10 mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col px-4 sm:px-8"
      >
        {/* 1. Pinned 3D Z-Flythrough Stage: Principal -> Dean & Associate Dean -> Faculty Coordinators -> Student Coordinators */}
        <section
          ref={leadershipStageRef}
          aria-label="Leadership & Coordinators"
          className="relative ml-[calc(50%-50vw)] h-[100dvh] w-screen overflow-hidden motion-reduce:h-auto"
        >
          {/* Layer 1: Principal */}
          <div
            ref={principalLayerRef}
            className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center px-4 pt-16 pb-20 sm:px-8 sm:pt-0 sm:pb-0 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Principal" />
            <div className="mx-auto flex w-full max-w-[240px] items-center justify-center sm:max-w-md">
              {principalEntry ? <CleanTeamCard member={principalEntry} /> : null}
            </div>
          </div>

          {/* Layer 2: Dean & Associate Dean */}
          <div
            ref={deansLayerRef}
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-3 pt-16 pb-20 sm:px-8 sm:pt-0 sm:pb-0 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Dean & Associate Dean" />
            <div className="mx-auto grid w-full max-w-4xl grid-cols-2 justify-items-center gap-3 sm:gap-20">
              {deanEntries.map((member) => (
                <div key={member.id} data-pair-card className="w-full max-w-[180px] will-change-transform sm:max-w-[300px]">
                  <CleanTeamCard member={member} compact />
                </div>
              ))}
            </div>
          </div>

          {/* Layer 3: Faculty Coordinators */}
          <div
            ref={facultyLayerRef}
            data-tour-chapter="3"
            className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-3 pt-16 pb-20 sm:px-8 sm:pt-0 sm:pb-0 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Faculty Coordinators" />
            <div className="mx-auto grid w-full max-w-4xl grid-cols-2 justify-items-center gap-3 sm:gap-20">
              {facultyCoords.map((member) => (
                <div key={member.id} data-pair-card className="w-full max-w-[180px] will-change-transform sm:max-w-[300px]">
                  <CleanTeamCard member={member} compact />
                </div>
              ))}
            </div>
          </div>

          {/* Layer 4: Student Coordinators */}
          <div
            ref={studentLayerRef}
            data-tour-chapter="2"
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-3 pt-20 pb-20 sm:px-8 sm:pt-0 sm:pb-0 motion-reduce:relative motion-reduce:min-h-dvh"
          >
            <SectionHeading title="Student Coordinators" subtitle="Students in Charge" />
            <div className="mx-auto grid w-full max-w-6xl grid-cols-2 justify-items-center gap-x-3 gap-y-2 sm:flex sm:flex-nowrap sm:items-start sm:justify-center sm:gap-6">
              {studentCoords.map((member, idx) => (
                <div
                  key={member.id}
                  data-student-center={
                    studentCoords.length >= 3 && idx === Math.floor(studentCoords.length / 2)
                      ? "true"
                      : undefined
                  }
                  className={
                    studentCoords.length >= 4
                      ? "w-full max-w-[106px] sm:w-[calc((100%-2.25rem)/4)] sm:min-w-0 sm:max-w-[215px]"
                      : "w-full max-w-[130px] sm:w-[calc((100%-1.5rem)/3)] sm:min-w-0 sm:max-w-[240px]"
                  }
                >
                  <CleanTeamCard member={member} compact />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Unified Card Spread: Web Devs -> Flip -> The Valkyries -> Flip -> Krishna Raj */}
        <section
          ref={spreadSectionRef}
          aria-label="Web Devs, The Valkyries & Krishna Raj"
          style={
            {
              perspective: "1200px",
              "--show-devs": 1,
              "--show-valk": 0,
              "--show-krishna": 0,
            } as React.CSSProperties
          }
          className="relative flex min-h-[100dvh] flex-col items-center justify-center py-12"
        >
          {/* Cross-fading Section Heading */}
          <div className="relative z-10 w-full">
            <div style={{ opacity: "var(--show-devs, 1)" }} className="transition-opacity duration-150">
              <SectionHeading title="Web Devs" subtitle="The Mortals Behind the Myth" />
            </div>
            <div
              style={{ opacity: "var(--show-valk, 0)" }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-150"
            >
              <SectionHeading title="The Valkyries" subtitle="QA & Testing · Masters of Validation" />
            </div>
            <div
              style={{ opacity: "var(--show-krishna, 0)" }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-150"
            >
              <SectionHeading
                title="The Raven"
                subtitle="Technical Support · The Trusted Ally"
              />
            </div>
          </div>

          {/* 3D Flip Stage holding all three faces */}
          <div className="relative z-10 w-full">
            {/* Face 1: Web Devs */}
            <div
              style={{
                transform: "rotateY(calc(var(--flip1, 0) * 180deg))",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: "var(--show-devs, 1)",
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
                      src: "/assets/creators/gokul-card.png",
                      alt: "Gokul — Web Developer",
                      tag: "Web Developer",
                      title: "Gokul",
                    },
                  ] satisfies SpreadCardItem[]
                }
              />
            </div>

            {/* Face 2: The Valkyries */}
            <div
              style={{
                transform:
                  "rotateY(calc(-180deg + var(--flip1, 0) * 180deg + var(--flip2, 0) * 180deg))",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: "var(--show-valk, 0)",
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

            {/* Face 3: Krishna Raj */}
            <div
              style={{
                transform: "rotateY(calc(-180deg + var(--flip2, 0) * 180deg))",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                opacity: "var(--show-krishna, 0)",
                pointerEvents: "none",
              }}
              className="absolute inset-0 flex w-full items-center justify-center will-change-transform"
            >
              <div className="relative flex h-[390px] w-full max-w-5xl items-center justify-center select-none sm:h-[480px]">
                <div className="relative h-[310px] w-[225px] overflow-hidden rounded-2xl bg-[#091216] shadow-[0_16px_38px_rgba(0,0,0,0.8)] sm:h-[395px] sm:w-[285px]">
                  <img
                    src="/assets/creators/krishna-raj.jpg"
                    alt="Krishna Raj"
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 h-11 w-11 rounded-tl-2xl border-t-[2.5px] border-l-[2.5px] border-[#D4B074] drop-shadow-[0_0_8px_rgba(212,176,116,0.45)]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 h-11 w-11 rounded-br-2xl border-r-[2.5px] border-b-[2.5px] border-[#D4B074] drop-shadow-[0_0_8px_rgba(212,176,116,0.45)]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 text-left">
                    <p className="font-mono-hud text-[9.5px] font-bold tracking-[0.16em] text-[#6EE7B7] uppercase">
                      Development Assistant
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold text-[#F2ECE1] sm:text-base">
                      Krishna Raj
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Pinned 3D Z-Flythrough Stage: Event-wise Crew Coordinators */}
        <section
          ref={eventsStageRef}
          aria-label="Event Coordinators Showcase"
          className="relative ml-[calc(50%-50vw)] h-[100dvh] w-screen overflow-hidden motion-reduce:h-auto"
        >

          {/* Layer 3+: Event-wise Crew Coordinators (single-row layout, split to both sides on exit) */}
          {eventGroups.map((group, idx) => {
            const count = group.members.length;
            const cardSizeClass =
              count >= 5
                ? "w-full max-w-[102px] sm:w-[calc((100%-2.5rem)/5)] sm:min-w-0 sm:max-w-[165px]"
                : count === 4
                  ? "w-full max-w-[122px] sm:w-[calc((100%-2.25rem)/4)] sm:min-w-0 sm:max-w-[205px]"
                  : count === 3
                    ? "w-[calc((100%-1rem)/3)] min-w-0 max-w-[115px] sm:max-w-[240px]"
                    : count === 2
                      ? "w-[calc((100%-0.75rem)/2)] max-w-[148px] sm:w-[275px] sm:max-w-[275px]"
                      : "w-[180px] sm:w-[275px]";

            return (
              <div
                key={group.slug}
                ref={(el) => {
                  eventLayerRefs.current[idx] = el;
                }}
                data-tour-chapter={idx === eventGroups.length - 1 ? "4" : undefined}
                style={{ zIndex: Math.max(1, 18 - idx) }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 pt-16 pb-20 sm:px-8 sm:pt-0 sm:pb-16 motion-reduce:relative motion-reduce:min-h-dvh"
              >
                <SectionHeading
                  title={group.title}
                  subtitle={`${group.club} · Event Coordinators`}
                />
                <div
                  className={
                    count >= 5
                      ? "mx-auto grid w-full max-w-6xl grid-cols-3 justify-items-center gap-x-2 gap-y-2.5 sm:flex sm:flex-nowrap sm:items-start sm:justify-center sm:gap-5"
                      : count === 4
                        ? "mx-auto grid w-full max-w-6xl grid-cols-2 justify-items-center gap-x-3 gap-y-2.5 sm:flex sm:flex-nowrap sm:items-start sm:justify-center sm:gap-5"
                        : "mx-auto flex w-full max-w-6xl flex-nowrap items-start justify-center gap-2.5 sm:gap-5"
                  }
                >
                  {group.members.map((member) => (
                    <div
                      key={member.id}
                      data-coord-card
                      className={`${cardSizeClass} shrink-0 will-change-transform`}
                    >
                      <CleanTeamCard member={member} compact={count >= 2} />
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
