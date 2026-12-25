import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { eventsData } from "@/data/events";
import { teamData } from "@/data/team";
import { TeamConvergence } from "@/components/team/convergence/TeamConvergence";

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
          {/* Subtle inner vignette so portrait melts seamlessly into the stone frame */}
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

export function TeamPage() {
  const mainRef = useRef<HTMLElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const [convergenceReady, setConvergenceReady] = useState(false);

  const handleConvergenceReady = useCallback(() => {
    setConvergenceReady(true);
  }, []);

  const handleSkipToTeam = useCallback(() => {
    document.getElementById("team-roster")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!convergenceReady) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced || !mainRef.current) return;

    const ctx = gsap.context(() => {
      // 1. Fixed temple pillars background slow depth drift
      gsap.fromTo(
        bgParallaxRef.current,
        { yPercent: -5, scale: 1.1 },
        {
          yPercent: 6,
          scale: 1.02,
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

      // 3. Section headings rise cleanly into view
      gsap.utils.toArray<HTMLElement>("[data-team-heading]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 38, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      // 4. Portrait arch cards glide upward with subtle depth stagger
      gsap.utils.toArray<HTMLElement>("[data-team-card]").forEach((card, idx) => {
        gsap.fromTo(
          card,
          { y: 52, scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.72,
            delay: (idx % 4) * 0.06,
            ease: "power2.out",
            scrollTrigger: {
              trigger: card,
              start: "top 90%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    }, mainRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => ctx.revert();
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
    <main ref={mainRef} className="relative min-h-[100dvh] w-full overflow-x-hidden pb-28">
      {/* Fixed ancient temple pillars background with gentle scroll parallax */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat will-change-transform"
        style={{ backgroundImage: "url('/brand/team-bg.jpg')" }}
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
        className="relative z-10 mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col gap-16 px-4 pt-20 sm:gap-20 sm:px-8"
      >
        {/* 1. Student Coordinators — both side by side */}
        <section aria-label="Student Coordinators">
          <SectionHeading title="Student Coordinators" subtitle="Students in Charge" />
          <div className="mx-auto grid max-w-3xl grid-cols-1 justify-items-center gap-8 sm:grid-cols-2 sm:gap-10">
            {studentCoords.map((member) => (
              <TeamArchCard key={member.id} member={member} />
            ))}
          </div>
        </section>

        {/* 2. Faculty Coordinators — both side by side */}
        <section aria-label="Faculty Coordinators">
          <SectionHeading title="Faculty Coordinators" subtitle={BRAND.org} />
          <div className="mx-auto grid max-w-3xl grid-cols-1 justify-items-center gap-8 sm:grid-cols-2 sm:gap-10">
            {facultyCoords.map((member) => (
              <TeamArchCard key={member.id} member={member} />
            ))}
          </div>
        </section>

        {/* 3. All Coordinators — full grid of all remaining team members */}
        <section aria-label="Coordinators">
          <SectionHeading title="Coordinators" subtitle="TRACES’27 Crew" />
          <div className="grid grid-cols-1 justify-items-center gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {missionCoords.map((member) => (
              <TeamArchCard key={member.id} member={member} compact />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
