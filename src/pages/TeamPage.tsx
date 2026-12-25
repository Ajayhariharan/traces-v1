import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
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
  const heroMediaRef = useRef<HTMLDivElement | null>(null);
  const heroCueRef = useRef<HTMLButtonElement | null>(null);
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
      // 1. Hero GIF scroll-driven depth zoom & fade parallax
      gsap.to(heroMediaRef.current, {
        yPercent: 20,
        scale: 1.16,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: {
          trigger: "#team-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.45,
          refreshPriority: 0,
        },
      });

      gsap.to(heroCueRef.current, {
        y: -26,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "#team-hero",
          start: "top top",
          end: "45% top",
          scrub: 0.35,
          refreshPriority: 0,
        },
      });

      // 2. Fixed temple pillars background slow depth drift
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

      {/* Full-viewport Hazard Marquee Hero (Studio Macaco style) with leftward scrolling yellow stripes */}
      <section
        id="team-hero"
        aria-label="Meet Our Team Intro"
        className="hazard-halftone-bg relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden"
      >
        {/* Subtle technical corner crosshairs */}
        <span aria-hidden="true" className="pointer-events-none absolute top-[18%] left-[15%] font-mono-hud text-xl font-thin text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-[21%] right-[31%] font-mono-hud text-lg font-thin text-[#F6FF00]/80">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-[23%] right-[16%] font-mono-hud text-xl font-thin text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[22%] left-[31%] font-mono-hud text-lg font-thin text-[#F6FF00]/80">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[18%] left-[15%] font-mono-hud text-xl font-thin text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[18%] right-[15%] font-mono-hud text-xl font-thin text-white/30">+</span>

        {/* Left & Right abstract vertical monolith blocks framing the hazard band */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-[12%] left-2 hidden flex-col justify-between sm:flex md:left-5">
          <div className="h-24 w-7 bg-[#030303] border border-white/5" />
          <div className="h-32 w-8 bg-[#030303]" />
          <div className="h-20 w-7 bg-[#030303]" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-[12%] right-2 hidden flex-col justify-between sm:flex md:right-5">
          <div className="h-28 w-7 bg-[#030303] border border-white/5" />
          <div className="h-24 w-8 bg-[#030303]" />
          <div className="h-32 w-7 bg-[#030303]" />
        </div>

        {/* Diagonal electric-yellow hazard stripes scrolling continuously leftward like a marquee */}
        <div
          aria-hidden="true"
          className="hazard-stripe-marquee pointer-events-none absolute inset-x-0 top-1/2 h-[26vh] min-h-[160px] max-h-[250px] -translate-y-1/2 opacity-95 shadow-[0_0_60px_rgba(246,255,0,0.12)]"
        />

        {/* Center dark-gold metallic armored helmet silhouette sitting in front of the moving stripes */}
        <div
          ref={heroMediaRef}
          className="pointer-events-none relative z-10 flex h-full w-full items-center justify-center will-change-transform"
        >
          <svg
            viewBox="0 0 600 760"
            fill="none"
            aria-hidden="true"
            className="h-[92vh] w-auto max-w-[92vw] drop-shadow-[0_28px_60px_rgba(0,0,0,0.92)]"
          >
            <defs>
              <linearGradient id="armorDark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#26210c" />
                <stop offset="45%" stopColor="#0f0e08" />
                <stop offset="100%" stopColor="#050504" />
              </linearGradient>
              <linearGradient id="armorGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF59D" />
                <stop offset="40%" stopColor="#E6CA1E" />
                <stop offset="100%" stopColor="#4F4209" />
              </linearGradient>
              <linearGradient id="armorMid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5C5016" />
                <stop offset="50%" stopColor="#1D1A0B" />
                <stop offset="100%" stopColor="#090805" />
              </linearGradient>
            </defs>
            {/* Torso / broad shoulder armor */}
            <path d="M120 760 L198 545 L280 480 L380 475 L465 535 L525 760 Z" fill="url(#armorDark)" />
            <path d="M202 548 L292 505 L368 525 L418 760 L260 760 Z" fill="url(#armorMid)" opacity="0.72" />
            <path d="M402 492 L485 552 L538 760 L445 760 Z" fill="#1C1909" />
            <path d="M214 548 L295 508 L268 625 L198 612 Z" fill="#080806" stroke="url(#armorGold)" strokeWidth="1.5" opacity="0.85" />
            {/* Neck armored cables */}
            <path d="M250 492 L292 390 L372 415 L366 510 Z" fill="#070705" />
            {/* Main angular helmet dome & visor */}
            <path d="M292 14 L235 128 L195 162 L176 268 L152 332 L205 398 L242 440 L330 415 L392 365 L408 260 L374 172 L338 118 Z" fill="url(#armorDark)" />
            {/* Upper swept wing crest */}
            <path d="M292 14 L245 148 L302 128 L334 38 Z" fill="url(#armorMid)" stroke="url(#armorGold)" strokeWidth="1.4" />
            <path d="M242 152 L332 104 L374 166 L278 192 Z" fill="#1D1A0B" stroke="#7A6818" strokeWidth="1.2" />
            {/* Secondary angular cheek & crown plates */}
            <path d="M196 164 L276 192 L262 292 L182 272 Z" fill="#14130A" />
            <path d="M276 192 L374 166 L396 256 L292 276 Z" fill="url(#armorMid)" />
            <path d="M180 272 L262 292 L242 436 L154 334 Z" fill="#050504" />
            {/* Side temple mechanical highlight (glowing gold glint like reference) */}
            <path d="M286 205 L334 192 L348 228 L296 244 Z" fill="url(#armorGold)" opacity="0.92" />
            <path d="M292 248 L368 232 L386 276 L312 294 Z" fill="#3B330D" stroke="#D4BC22" strokeWidth="1.2" />
            {/* Dark visor slit & chin edge */}
            <path d="M178 274 L248 294 L228 368 L160 330 Z" fill="#020202" />
            <path d="M228 368 L286 356 L306 404 L242 436 Z" fill="#1E1B0C" stroke="#A6921C" strokeWidth="1.2" />
            {/* Crisp gold specular rim lines */}
            <path d="M292 14 L236 128 L195 162 L176 268" stroke="url(#armorGold)" strokeWidth="2.2" fill="none" strokeLinejoin="round" />
            <path d="M336 118 L374 172 L408 260 L392 365" stroke="#B59F1F" strokeWidth="1.6" fill="none" />
            <path d="M202 548 L280 480 L380 475 L465 535" stroke="url(#armorGold)" strokeWidth="1.6" fill="none" opacity="0.7" />
          </svg>
        </div>

        {/* Center Hero Lockup over lower armor chest (exact Studio Macaco layout) */}
        <div className="absolute inset-x-0 bottom-[10%] z-20 flex flex-col items-center px-4 text-center sm:bottom-[11%]">
          <p className="font-mono-hud text-[11px] font-bold tracking-[0.42em] text-white/95 uppercase sm:text-xs">
            TRACES’27
          </p>
          <h1
            className="mt-1 font-display text-4xl font-black tracking-[0.12em] text-white uppercase drop-shadow-[0_6px_26px_rgba(0,0,0,0.95)] sm:text-6xl"
            style={{ transform: "skewX(-10deg)" }}
          >
            OUR TEAM
          </h1>
          <p className="mt-2 font-mono-hud text-[11px] tracking-[0.1em] text-[#E2E8E2] sm:text-xs">
            {"{the mortals behind the myth}"}
          </p>

          <button
            ref={heroCueRef}
            type="button"
            onClick={() =>
              document.getElementById("team-convergence")?.scrollIntoView({ behavior: "smooth" })
            }
            aria-label="Scroll to explore team"
            className="mt-5 inline-flex cursor-pointer items-center gap-2 bg-[#F6FF00] px-5 py-2 font-mono-hud text-[11px] font-extrabold tracking-[0.18em] text-[#070706] uppercase shadow-[0_0_24px_rgba(246,255,0,0.28)] transition hover:scale-105 hover:bg-[#FFFF52] active:scale-95"
          >
            <span>Scroll To Explore</span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Smooth dark fade merging bottom edge into the temple hall roster */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24"
          style={{
            background: "linear-gradient(to bottom, transparent 0%, rgba(6,10,12,0.95) 100%)",
          }}
        />
      </section>

      {/* The Convergence — Ajay × Gokul motion-comic story (right after #team-hero, before #team-roster) */}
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
