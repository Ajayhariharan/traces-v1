import { type CSSProperties, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowRight, Calendar, ChevronDown, ExternalLink, Instagram, LogIn, Mail, MapPin, Phone, Users } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { SkyAtmosphere } from "@/components/SkyAtmosphere";
import { TracesLogoAssembly } from "@/components/TracesLogoAssembly";
import { AwakeningFxCanvas, type FxController } from "@/components/home/awakening/AwakeningFxCanvas";
import { PedestalEnergySvg } from "@/components/home/awakening/PedestalEnergySvg";
import { AsgardEnergySvg, type AsgardEnergyRefs } from "@/components/home/asgard/AsgardEnergySvg";
import {
  AsgardParticlesCanvas,
  type AsgardParticlesController,
} from "@/components/home/asgard/AsgardParticlesCanvas";
import { AsgardTitleOverlay, type AsgardTitleRefs } from "@/components/home/asgard/AsgardTitleOverlay";
import { BRAND } from "@/config/brand";
import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { CLUB_NAMES } from "@/data/team";
import { getSupabaseClient } from "@/lib/supabase";
import type { PageRoute } from "@/types/navigation";

gsap.registerPlugin(ScrollTrigger);

/**
 * Welcome page:
 * 1. Pinned 100dvh parallax stage — scrolling disperses every hero layer
 *    (sky, stars, clouds, split TRACES letters, mountains, stone, sparkles,
 *    and 6 orbiting relics) while Section 2 (Card, CTAs, Monumental Countdown)
 *    materializes in place without normal page scrolling.
 * 2. Festival Highlights band seamlessly below after the pinned reveal.
 */
const SEC2_RUNES = [
  { glyph: "ᚠ", left: "13%", top: "73%", size: "1.1rem", dur: "3.1s", delay: "0s" },
  { glyph: "ᚾ", left: "16.5%", top: "76%", size: "0.95rem", dur: "4.0s", delay: "0.8s" },
  { glyph: "ᚱ", left: "19.5%", top: "79%", size: "1.15rem", dur: "2.8s", delay: "1.4s" },
  { glyph: "ᛞ", left: "11%", top: "82%", size: "1.05rem", dur: "3.6s", delay: "0.3s" },
  { glyph: "ᛟ", left: "14.5%", top: "85%", size: "1.2rem", dur: "2.9s", delay: "1.9s" },
  { glyph: "ᛏ", left: "18%", top: "89%", size: "1.0rem", dur: "3.8s", delay: "1.1s" },
  { glyph: "ᚲ", left: "7%", top: "78%", size: "0.95rem", dur: "3.3s", delay: "0.5s" },
  { glyph: "ᚠ", left: "80.5%", top: "73%", size: "1.2rem", dur: "3.4s", delay: "0.4s" },
  { glyph: "ᚻ", left: "84.5%", top: "75.5%", size: "1.05rem", dur: "2.7s", delay: "1.5s" },
  { glyph: "ᛟ", left: "82.5%", top: "81%", size: "1.25rem", dur: "3.9s", delay: "0.9s" },
  { glyph: "ᛊ", left: "86.5%", top: "84%", size: "1.0rem", dur: "3.0s", delay: "1.8s" },
  { glyph: "ᚱ", left: "79%", top: "88%", size: "1.1rem", dur: "3.5s", delay: "0.2s" },
  { glyph: "ᚷ", left: "89%", top: "79%", size: "0.95rem", dur: "4.2s", delay: "1.2s" },
  { glyph: "ᛉ", left: "6%", top: "24%", size: "0.9rem", dur: "4.4s", delay: "0.7s" },
  { glyph: "ᚦ", left: "93%", top: "22%", size: "0.9rem", dur: "3.7s", delay: "1.6s" },
];

const SEC2_ORBS = [
  { left: "4.2%", top: "16%", size: 5, dur: "2.9s", delay: "0.1s" },
  { left: "10.5%", top: "30%", size: 3.5, dur: "3.6s", delay: "1.1s" },
  { left: "5.8%", top: "55%", size: 4.5, dur: "2.5s", delay: "0.6s" },
  { left: "13%", top: "63%", size: 4, dur: "3.8s", delay: "1.7s" },
  { left: "8.2%", top: "74%", size: 3.5, dur: "2.7s", delay: "0.9s" },
  { left: "21%", top: "67%", size: 3, dur: "4.1s", delay: "1.4s" },
  { left: "24%", top: "91%", size: 4, dur: "3.2s", delay: "0.3s" },
  { left: "33%", top: "14%", size: 3, dur: "3.9s", delay: "1.5s" },
  { left: "47%", top: "11%", size: 3.5, dur: "2.8s", delay: "0.4s" },
  { left: "66%", top: "15%", size: 3, dur: "3.4s", delay: "1.2s" },
  { left: "78%", top: "62%", size: 4, dur: "2.6s", delay: "0.8s" },
  { left: "85%", top: "56%", size: 4.5, dur: "3.7s", delay: "1.9s" },
  { left: "91.5%", top: "34%", size: 3.5, dur: "3.0s", delay: "0.5s" },
  { left: "94%", top: "69%", size: 5, dur: "2.4s", delay: "1.3s" },
  { left: "89.5%", top: "86%", size: 4.5, dur: "3.5s", delay: "0.2s" },
  { left: "75%", top: "92%", size: 3.5, dur: "4.0s", delay: "1.6s" },
  { left: "87%", top: "16%", size: 3.5, dur: "2.9s", delay: "1.0s" },
  { left: "26%", top: "52%", size: 3, dur: "3.3s", delay: "0.7s" },
];

function Sec2RuneTwinkle() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {SEC2_RUNES.map((r, i) => (
        <span
          key={`rune-${i}`}
          className="sec2-rune-glyph absolute font-mono-hud font-bold text-[#9BF5CE] select-none"
          style={
            {
              left: r.left,
              top: r.top,
              fontSize: r.size,
              "--dur": r.dur,
              "--delay": r.delay,
            } as CSSProperties
          }
        >
          {r.glyph}
        </span>
      ))}
      {SEC2_ORBS.map((o, i) => (
        <span
          key={`orb-${i}`}
          className={`sec2-orb-dot absolute rounded-full bg-[#C7FFE4] ${i % 2 === 0 ? "" : "hidden sm:block"}`}
          style={
            {
              left: o.left,
              top: o.top,
              width: `${o.size}px`,
              height: `${o.size}px`,
              "--dur": o.dur,
              "--delay": o.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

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

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );

  const pinStageRef = useRef<HTMLElement | null>(null);
  const skyParallaxRef = useRef<HTMLDivElement | null>(null);
  const mountainParallaxRef = useRef<HTMLDivElement | null>(null);
  const stoneParallaxRef = useRef<HTMLDivElement | null>(null);
  const fadeBottomRef = useRef<HTMLDivElement | null>(null);
  const sec1CueRef = useRef<HTMLButtonElement | null>(null);

  // Awakening of Mjölnir (100% scroll-driven intro before Section 1 dispersion)
  const awakeningMaskRef = useRef<HTMLDivElement | null>(null);
  const awakeningShockwaveRef = useRef<HTMLDivElement | null>(null);
  const awakeningShadowRef = useRef<HTMLDivElement | null>(null);
  const awakeningMjolnirRef = useRef<HTMLDivElement | null>(null);
  const awakeningTitleRef = useRef<HTMLDivElement | null>(null);
  const awakeningPedestalFxRef = useRef<HTMLDivElement | null>(null);
  const awakeningCracksRef = useRef<SVGPathElement[]>([]);
  const awakeningHandprintRef = useRef<SVGGElement | null>(null);
  const awakeningHintRef = useRef<HTMLDivElement | null>(null);
  const awakeningFxRef = useRef<FxController | null>(null);
  const awakeningImpactFiredRef = useRef(false);

  const sec2LayerRef = useRef<HTMLDivElement | null>(null);
  const sec2BgRef = useRef<HTMLDivElement | null>(null);
  const sec2CardRef = useRef<HTMLDivElement | null>(null);
  const sec2ActionsRef = useRef<HTMLDivElement | null>(null);
  const sec2CountdownRef = useRef<HTMLDivElement | null>(null);
  const sec2CueRef = useRef<HTMLButtonElement | null>(null);
  const doorCloseLayerRef = useRef<HTMLDivElement | null>(null);
  const doorLeftRef = useRef<HTMLDivElement | null>(null);
  const doorRightRef = useRef<HTMLDivElement | null>(null);
  const doorSeamRef = useRef<HTMLDivElement | null>(null);
  const doorCaptionRef = useRef<HTMLDivElement | null>(null);
  const buildingBgRef = useRef<HTMLDivElement | null>(null);
  const asgardCamRef = useRef<HTMLDivElement | null>(null);
  const asgardDimRef = useRef<HTMLDivElement | null>(null);
  const asgardEnergyRef = useRef<AsgardEnergyRefs>({
    terraceLeft: [],
    terraceRight: [],
    climbLeft: [],
    climbRight: [],
    domeGlow: null,
    sphere: null,
    beam: null,
    shock: null,
  });
  const asgardTitleRef = useRef<AsgardTitleRefs>({
    itsGroup: null,
    itsLetters: [],
    festGroup: null,
    festLetters: [],
    tceGroup: null,
    tceOutline: null,
    tceFill: null,
    assembledWrap: null,
    shineOverlay: null,
  });
  const asgardParticlesRef = useRef<AsgardParticlesController | null>(null);
  const portalStageRef = useRef<HTMLDivElement | null>(null);
  const innerLeafLeftRef = useRef<HTMLImageElement | null>(null);
  const innerLeafRightRef = useRef<HTMLImageElement | null>(null);

  const lenisRef = useRef<Lenis | null>(null);
  const pinTriggerRef = useRef<ScrollTrigger | null>(null);
  const INTRO_OFFSET = 18;
  const [registeredCount, setRegisteredCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const loadCount = async () => {
      let sheetCount = 0;
      let sbCount = 0;
      try {
        const res = await fetch("/api/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "participant_count" }),
        });
        if (res.ok) {
          const json = (await res.json().catch(() => ({}))) as { count?: number };
          if (typeof json.count === "number") sheetCount = json.count;
        }
      } catch {
        // Ignore
      }
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const { count } = await supabase
            .from("participants")
            .select("*", { count: "exact", head: true });
          if (typeof count === "number") sbCount = count;
        } catch {
          // Ignore
        }
      }
      if (active) {
        const best = Math.max(sheetCount, sbCount);
        setRegisteredCount(best);
      }
    };
    void loadCount();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const stage = pinStageRef.current;
    if (!stage) return;

    window.scrollTo(0, 0);

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.0,
      infinite: false,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(500, 33);

    const ctx = gsap.context(() => {
      const trPx = stage.querySelector(".hero-px-tr");
      const aPx = stage.querySelector(".hero-px-a");
      const cesPx = stage.querySelector(".hero-px-ces");

      // ---- Initial state for Awakening of Mjölnir (100% pure black until user scrolls) ----
      gsap.set(awakeningMaskRef.current, { opacity: 1, "--illu-r": "0%" });
      gsap.set(awakeningShockwaveRef.current, { opacity: 0, scale: 0.15 });
      gsap.set(awakeningShadowRef.current, { opacity: 0 });
      gsap.set(awakeningMjolnirRef.current, {
        xPercent: -46,
        yPercent: -74,
        x: "48vw",
        y: "-56vh",
        scale: 0.55,
        rotation: 34,
        autoAlpha: 0,
      });
      gsap.set(awakeningTitleRef.current, { yPercent: 62, opacity: 0 });
      gsap.set(awakeningPedestalFxRef.current, { opacity: 1, yPercent: 0, scale: 1 });
      gsap.set(awakeningHandprintRef.current, { opacity: 0 });
      awakeningCracksRef.current.forEach((el) => {
        if (!el) return;
        const len = el.getTotalLength?.() || 180;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 });
      });
      gsap.set(fadeBottomRef.current, { opacity: 0 });
      gsap.set(sec1CueRef.current, { opacity: 0, y: 0 });
      gsap.set(awakeningHintRef.current, { opacity: 1, y: 0 });

      gsap.set(sec2BgRef.current, { opacity: 0, scale: 1.1 });
      gsap.set(sec2CardRef.current, { opacity: 0, y: 80, scale: 0.9 });
      gsap.set(sec2ActionsRef.current, { opacity: 0, y: 115, scale: 0.92 });
      gsap.set(sec2CountdownRef.current, { opacity: 0, y: 145, scale: 0.9 });
      gsap.set(sec2CueRef.current, { opacity: 0, y: 24 });
      // Doors start completely off-screen left & right so Section 2 is 100% unobstructed
      gsap.set(doorCloseLayerRef.current, { opacity: 1 });
      gsap.set(doorLeftRef.current, { xPercent: -104, opacity: 1 });
      gsap.set(doorRightRef.current, { xPercent: 104, opacity: 1 });
      gsap.set(doorSeamRef.current, { opacity: 0 });
      gsap.set(doorCaptionRef.current, { opacity: 0, x: -24 });
      gsap.set(buildingBgRef.current, { opacity: 0, scale: 1.06 });
      gsap.set(asgardCamRef.current, { scale: 1.06, yPercent: 0 });
      gsap.set(asgardDimRef.current, { opacity: 0.28 });

      // Init Asgard SVG stroke-dash paths for scroll-drawn golden energy
      const initDrawPaths = (paths: SVGPathElement[]) => {
        paths.forEach((el) => {
          if (!el) return;
          const len = el.getTotalLength?.() || 600;
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 });
        });
      };
      initDrawPaths(asgardEnergyRef.current.terraceLeft);
      initDrawPaths(asgardEnergyRef.current.terraceRight);
      initDrawPaths(asgardEnergyRef.current.climbLeft);
      initDrawPaths(asgardEnergyRef.current.climbRight);
      gsap.set(asgardEnergyRef.current.domeGlow, { opacity: 0 });
      gsap.set(asgardEnergyRef.current.sphere, { opacity: 0, scale: 0.4 });
      gsap.set(asgardEnergyRef.current.beam, { opacity: 0, scaleY: 0.1 });
      gsap.set(asgardEnergyRef.current.shock, { opacity: 0, scale: 0.4 });

      // Init Asgard Title three independent word groups
      gsap.set(asgardTitleRef.current.itsGroup, {
        yPercent: 145,
        xPercent: 0,
        scale: 0.88,
        rotationX: 16,
        opacity: 0,
      });
      gsap.set(asgardTitleRef.current.festGroup, {
        yPercent: 145,
        xPercent: 0,
        scale: 0.88,
        rotationX: 16,
        opacity: 0,
      });
      gsap.set(asgardTitleRef.current.tceGroup, { scale: 0.82, opacity: 0 });
      gsap.set(asgardTitleRef.current.tceOutline, { opacity: 0 });
      gsap.set(asgardTitleRef.current.tceFill, { clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(asgardTitleRef.current.assembledWrap, { opacity: 0, scale: 0.96 });
      gsap.set(asgardTitleRef.current.shineOverlay, {
        backgroundPosition: "160% 0%",
        opacity: 0,
      });

      gsap.set(portalStageRef.current, { opacity: 0, scale: 1 });
      gsap.set(innerLeafLeftRef.current, { xPercent: 0 });
      gsap.set(innerLeafRightRef.current, { xPercent: 0 });

      let tlRef: gsap.core.Timeline | null = null;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: () =>
            "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 7.2 : 8.6)),
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const totalDur = tlRef?.duration() || INTRO_OFFSET + 25.1;
            const t = self.progress * totalDur;
            const awakenP = gsap.utils.clamp(0, 1, t / INTRO_OFFSET);

            if (sec2LayerRef.current) {
              sec2LayerRef.current.style.pointerEvents =
                t > INTRO_OFFSET + 19.6 ? "auto" : "none";
            }
            if (sec1CueRef.current) {
              sec1CueRef.current.style.pointerEvents =
                t >= 16.56 && t < INTRO_OFFSET + 2.0 ? "auto" : "none";
            }

            // Drive deterministic golden particles for THE ASCENSION OF ASGARD (t = 27.2 -> 34.2)
            const asgardP = gsap.utils.clamp(0, 1, (t - (INTRO_OFFSET + 9.2)) / 7.0);
            asgardParticlesRef.current?.setProgress(asgardP);

            // Drive procedural lightning canvas strictly from scroll progress
            const fx = awakeningFxRef.current;
            if (!fx) return;

            if (awakenP <= 0.005) {
              awakeningImpactFiredRef.current = false;
              fx.setPhase("off");
            } else if (awakenP < 0.05) {
              awakeningImpactFiredRef.current = false;
              fx.setPhase("charge");
            } else if (awakenP < 0.28) {
              awakeningImpactFiredRef.current = false;
              const rect = awakeningMjolnirRef.current?.getBoundingClientRect();
              if (rect) {
                fx.setPhase(
                  "flight",
                  rect.left + rect.width * 0.46,
                  rect.top + rect.height * 0.62
                );
              } else {
                fx.setPhase("flight");
              }
            } else if (awakenP < 0.65) {
              if (!awakeningImpactFiredRef.current) {
                awakeningImpactFiredRef.current = true;
                const rect = awakeningShadowRef.current?.getBoundingClientRect();
                const ix = rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5;
                const iy = rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.61;
                fx.triggerImpact(ix, iy);
              } else {
                fx.setPhase("done");
              }
            } else {
              fx.setPhase("done");
            }
          },
        },
      });

      tlRef = tl;
      pinTriggerRef.current = tl.scrollTrigger ?? null;

      // ================================================================
      // PHASE 0 (t = 0 -> 18): THE AWAKENING OF MJÖLNIR (100% scroll-driven)
      //  0% -  5% (0.00 ->  0.90): Pitch black; top-right storm charge
      //  5% - 28% (0.90 ->  5.04): Mjölnir descends diagonally to pedestal
      // 28% - 32% (5.04 ->  5.76): Impact burst, shockwave, local contact glow
      // 32% - 38% (5.76 ->  6.84): Impact hold — mountains remain pitch dark
      // 38% - 65% (6.84 -> 11.70): Expanding radial illumination reveals valley
      // 65% - 70% (11.70 -> 12.60): Full valley visible; title still hidden
      // 70% - 92% (12.60 -> 16.56): TRACES logo rises from behind mountain ridge
      // 92% - 100%(16.56 -> 18.00): Final resting hero + scroll cue fades in
      // ================================================================
      tl.to(
        awakeningHintRef.current,
        { opacity: 0, y: -16, duration: 0.85, ease: "none" },
        0
      )
        .to(
          awakeningMjolnirRef.current,
          { autoAlpha: 1, duration: 0.36, ease: "none" },
          0.9
        )
        .to(
          awakeningMjolnirRef.current,
          { x: 0, y: 0, scale: 1, rotation: 0, duration: 4.14, ease: "power1.in" },
          0.9
        )
        .to(
          awakeningShockwaveRef.current,
          { scale: 3.4, opacity: 0.95, duration: 0.36, ease: "power2.out" },
          5.04
        )
        .to(
          awakeningShockwaveRef.current,
          { opacity: 0, duration: 0.36, ease: "none" },
          5.4
        )
        .to(
          awakeningShadowRef.current,
          { opacity: 0.95, duration: 0.5, ease: "none" },
          5.04
        )
        .to(
          awakeningMaskRef.current,
          { "--illu-r": "16%", duration: 0.72, ease: "none" },
          5.04
        )
        // Impact hold: t = 5.76 -> 6.84 (only pedestal contact area lit)
        .to({}, { duration: 1.08 }, 5.76)
        // Expanding radial illumination from pedestal through mountains & sky
        .to(
          awakeningMaskRef.current,
          { "--illu-r": "135%", duration: 4.86, ease: "power1.inOut" },
          6.84
        )
        .to(
          awakeningCracksRef.current,
          { strokeDashoffset: 0, opacity: 0.9, duration: 3.2, stagger: 0.25, ease: "none" },
          6.84
        )
        .to(
          awakeningHandprintRef.current,
          { opacity: 0.95, duration: 2.2, ease: "none" },
          8.4
        )
        // Full valley illuminated briefly before logo rises: t = 11.7 -> 12.6
        .to(
          fadeBottomRef.current,
          { opacity: 1, duration: 2.4, ease: "none" },
          11.2
        )
        // TRACES logo rises from behind transparent mountain.png ridge
        .to(
          awakeningTitleRef.current,
          { yPercent: 0, opacity: 1, duration: 3.96, ease: "power2.out" },
          12.6
        )
        // Final resting state
        .to(
          awakeningMaskRef.current,
          { opacity: 0, duration: 1.2, ease: "none" },
          16.56
        )
        .to(
          awakeningCracksRef.current,
          { opacity: 0.36, duration: 1.2, ease: "none" },
          16.56
        )
        .to(
          awakeningHandprintRef.current,
          { opacity: 0.85, duration: 1.2, ease: "none" },
          16.56
        )
        .to(
          sec1CueRef.current,
          { opacity: 1, duration: 1.2, ease: "none" },
          16.56
        );

      // Phase 1: Every layer in Section 1 moves in 3D parallax & disperses (shifted by +INTRO_OFFSET)
      tl.to(
        sec1CueRef.current,
        { y: -22, opacity: 0, duration: 1.4, ease: "power1.out" },
        INTRO_OFFSET + 0
      )
        .to(
          fadeBottomRef.current,
          { opacity: 0, duration: 2.0, ease: "power1.out" },
          INTRO_OFFSET + 0
        )
        .to(
          skyParallaxRef.current,
          { yPercent: -6, scale: 1.16, opacity: 0.16, duration: 6.5, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          trPx,
          { xPercent: -28, yPercent: -120, rotation: -6, opacity: 0, duration: 4.8, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          aPx,
          { yPercent: -175, scale: 1.24, opacity: 0, duration: 5.0, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          cesPx,
          { xPercent: 28, yPercent: -120, rotation: 6, opacity: 0, duration: 4.8, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          stoneParallaxRef.current,
          { yPercent: 78, scale: 1.38, opacity: 0, duration: 5.2, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          awakeningMjolnirRef.current,
          { y: "42vh", scale: 1.28, autoAlpha: 0, duration: 5.2, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          awakeningShadowRef.current,
          { opacity: 0, duration: 2.0, ease: "power1.out" },
          INTRO_OFFSET + 0
        )
        .to(
          awakeningPedestalFxRef.current,
          { yPercent: 78, scale: 1.38, opacity: 0, duration: 5.2, ease: "power1.inOut" },
          INTRO_OFFSET + 0
        )
        .to(
          mountainParallaxRef.current,
          { yPercent: 48, scale: 1.26, opacity: 0, duration: 5.6, ease: "power1.inOut" },
          INTRO_OFFSET + 0.35
        );

      // Phase 2 (Reordered): Dark mythic temple doors slide in from FULL LEFT (-104%) and FULL RIGHT (+104%) after the hero disperses
      tl.to(
        doorLeftRef.current,
        { xPercent: 0, duration: 5.2, ease: "power2.inOut" },
        INTRO_OFFSET + 1.6
      )
        .to(
          doorRightRef.current,
          { xPercent: 0, duration: 5.2, ease: "power2.inOut" },
          INTRO_OFFSET + 1.6
        )
        .to(
          doorSeamRef.current,
          { opacity: 1, duration: 1.4, ease: "power2.out" },
          INTRO_OFFSET + 5.8
        )
        .to(
          doorCaptionRef.current,
          { opacity: 1, x: 0, duration: 1.5, ease: "power2.out" },
          INTRO_OFFSET + 6.0
        )
        // Cross-dissolve silently into the identical unified portal frame behind (zero visible cut!)
        .set(buildingBgRef.current, { opacity: 1 }, INTRO_OFFSET + 6.9)
        .set(portalStageRef.current, { opacity: 1 }, INTRO_OFFSET + 6.9)
        .to(
          doorLeftRef.current,
          { opacity: 0, duration: 0.9, ease: "power1.inOut" },
          INTRO_OFFSET + 7.0
        )
        .to(
          doorRightRef.current,
          { opacity: 0, duration: 0.9, ease: "power1.inOut" },
          INTRO_OFFSET + 7.0
        )
        // Smoothly fade seam glow & caption right as the inner doors start opening
        .to(
          doorSeamRef.current,
          { opacity: 0, duration: 1.3, ease: "power2.inOut" },
          INTRO_OFFSET + 7.9
        )
        .to(
          doorCaptionRef.current,
          { opacity: 0, x: -18, duration: 1.2, ease: "power2.inOut" },
          INTRO_OFFSET + 7.9
        )
        .set(doorCloseLayerRef.current, { opacity: 0 }, INTRO_OFFSET + 9.3)
        // Phase 3 (Connected): Slide ONLY the inner carved double doors left & right while zooming IN into the mythic TCE building!
        .to(
          innerLeafLeftRef.current,
          { xPercent: -102, duration: 4.0, ease: "power2.inOut" },
          INTRO_OFFSET + 8.5
        )
        .to(
          innerLeafRightRef.current,
          { xPercent: 102, duration: 4.0, ease: "power2.inOut" },
          INTRO_OFFSET + 8.5
        )
        .to(
          portalStageRef.current,
          { scale: 3.35, duration: 5.0, ease: "power2.inOut" },
          INTRO_OFFSET + 10.0
        )
        .to(
          portalStageRef.current,
          { opacity: 0, duration: 1.5, ease: "power1.inOut" },
          INTRO_OFFSET + 13.5
        )
        .to(
          buildingBgRef.current,
          { scale: 1, duration: 4.5, ease: "power2.out" },
          INTRO_OFFSET + 9.2
        );

      // ====================================================================
      // THE ASCENSION OF ASGARD — Normalised 0 -> 1 child timeline
      // Mounted at INTRO_OFFSET + 9.2 with duration 7.0 (ends at +16.2 right
      // before Festival Information & Countdown enters).
      // ====================================================================
      const ascensionTimeline = gsap.timeline({ defaults: { ease: "none" } });
      ascensionTimeline
        .addLabel("awakening", 0)
        .addLabel("goldenRise", 0.15)
        .addLabel("convergence", 0.45)
        .addLabel("birthOfTCE", 0.65)
        .addLabel("finalAscension", 0.82)
        .addLabel("complete", 1);

      // Phase 01 (0.00 -> 0.15): The Awakening — golden energy flows along terrace edges
      ascensionTimeline
        .to(asgardDimRef.current, { opacity: 0.08, duration: 0.15 }, 0)
        .to(
          asgardEnergyRef.current.terraceLeft,
          { strokeDashoffset: 0, opacity: 1, duration: 0.13, ease: "power1.inOut" },
          0.02
        )
        .to(
          asgardEnergyRef.current.terraceRight,
          { strokeDashoffset: 0, opacity: 1, duration: 0.13, ease: "power1.inOut" },
          0.02
        )
        // Phase 02 (0.15 -> 0.45): The Golden Rise — IT'S & FEST emerge from terrace mask
        .to(
          asgardTitleRef.current.itsGroup,
          { opacity: 1, duration: 0.04 },
          0.15
        )
        .to(
          asgardTitleRef.current.itsGroup,
          { yPercent: 0, scale: 1, rotationX: 0, duration: 0.27, ease: "power2.inOut" },
          0.15
        )
        .fromTo(
          asgardTitleRef.current.itsLetters,
          { y: 18 },
          { y: 0, duration: 0.16, stagger: 0.015, ease: "power2.out" },
          0.18
        )
        .to(
          asgardTitleRef.current.festGroup,
          { opacity: 1, duration: 0.04 },
          0.17
        )
        .to(
          asgardTitleRef.current.festGroup,
          { yPercent: 0, scale: 1, rotationX: 0, duration: 0.27, ease: "power2.inOut" },
          0.17
        )
        .fromTo(
          asgardTitleRef.current.festLetters,
          { y: 18 },
          { y: 0, duration: 0.16, stagger: 0.015, ease: "power2.out" },
          0.20
        )
        // Phase 03 (0.45 -> 0.65): The Convergence — camera pullback opens sky + energy climbs dome
        .to(
          asgardCamRef.current,
          { scale: 1.0, yPercent: 18, duration: 0.20, ease: "power2.inOut" },
          0.45
        )
        .to(
          asgardEnergyRef.current.climbLeft,
          { strokeDashoffset: 0, opacity: 1, duration: 0.18, ease: "power1.inOut" },
          0.45
        )
        .to(
          asgardEnergyRef.current.climbRight,
          { strokeDashoffset: 0, opacity: 1, duration: 0.18, ease: "power1.inOut" },
          0.45
        )
        .to(
          asgardEnergyRef.current.domeGlow,
          { opacity: 0.85, duration: 0.16, ease: "power1.out" },
          0.49
        )
        .to(
          asgardEnergyRef.current.sphere,
          { opacity: 1, scale: 1, duration: 0.08, ease: "power2.out" },
          0.58
        )
        // Phase 04 (0.65 -> 0.82): The Birth of TCE — beam upward + outline -> fill above dome
        .to(
          asgardEnergyRef.current.beam,
          { opacity: 0.92, scaleY: 1, duration: 0.08, ease: "power2.out" },
          0.65
        )
        .to(
          asgardEnergyRef.current.shock,
          { opacity: 0.9, scale: 4.8, duration: 0.10, ease: "power2.out" },
          0.65
        )
        .to(
          asgardEnergyRef.current.shock,
          { opacity: 0, duration: 0.06 },
          0.72
        )
        .to(
          asgardTitleRef.current.tceGroup,
          { opacity: 1, scale: 1, duration: 0.14, ease: "power2.out" },
          0.67
        )
        .to(
          asgardTitleRef.current.tceOutline,
          { opacity: 1, duration: 0.06, ease: "none" },
          0.67
        )
        .to(
          asgardTitleRef.current.tceFill,
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.11, ease: "power2.inOut" },
          0.71
        )
        .to(
          asgardTitleRef.current.tceOutline,
          { opacity: 0.14, duration: 0.06 },
          0.76
        )
        .to(
          asgardEnergyRef.current.beam,
          { opacity: 0, duration: 0.09, ease: "power1.inOut" },
          0.77
        )
        // Phase 05 (0.82 -> 1.00): The Final Ascension — assemble cleanly above dome + shine sweep
        .to(
          asgardTitleRef.current.itsGroup,
          { yPercent: -145, xPercent: 18, opacity: 0, duration: 0.09, ease: "power2.inOut" },
          0.82
        )
        .to(
          asgardTitleRef.current.festGroup,
          { yPercent: -145, xPercent: -18, opacity: 0, duration: 0.09, ease: "power2.inOut" },
          0.82
        )
        .to(
          asgardTitleRef.current.tceGroup,
          { opacity: 0, duration: 0.05 },
          0.86
        )
        .to(
          asgardTitleRef.current.assembledWrap,
          { opacity: 1, scale: 1, duration: 0.07, ease: "power2.out" },
          0.85
        )
        // Single continuous diagonal metallic light sweep across assembled title
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0.95, duration: 0.015 },
          0.89
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { backgroundPosition: "-60% 0%", duration: 0.075, ease: "power1.inOut" },
          0.89
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0, duration: 0.02 },
          0.955
        )
        // Settle divine energy into subtle architectural rim glow
        .to(
          [
            ...asgardEnergyRef.current.terraceLeft,
            ...asgardEnergyRef.current.terraceRight,
            ...asgardEnergyRef.current.climbLeft,
            ...asgardEnergyRef.current.climbRight,
          ],
          { opacity: 0, duration: 0.10 },
          0.86
        )
        .to(
          asgardEnergyRef.current.sphere,
          { opacity: 0, scale: 0.6, duration: 0.09 },
          0.85
        )
        .to(
          asgardEnergyRef.current.domeGlow,
          { opacity: 0.22, duration: 0.10 },
          0.87
        )
        // Stable readable final hold (0.95 -> 1.00)
        .to({}, { duration: 0.05 }, 0.95);

      // Fit normalised 0..1 timeline smoothly into the existing 7.0 unit window
      ascensionTimeline.duration(7.0);
      tl.add(ascensionTimeline, INTRO_OFFSET + 9.2);

      // Phase 4 (Reordered): Festival Information & Countdown emerges over the TCE building before the Footer
      tl.to(
          buildingBgRef.current,
          { opacity: 0, scale: 1.04, duration: 4.2, ease: "power1.inOut" },
          INTRO_OFFSET + 16.2
        )
        .to(
          sec2BgRef.current,
          { opacity: 1, scale: 1, duration: 4.8, ease: "power1.out" },
          INTRO_OFFSET + 16.2
        )
        .to(
          sec2CardRef.current,
          { y: 0, scale: 1, opacity: 1, duration: 4.2, ease: "power2.out" },
          INTRO_OFFSET + 17.1
        )
        .to(
          sec2ActionsRef.current,
          { y: 0, scale: 1, opacity: 1, duration: 4.1, ease: "power2.out" },
          INTRO_OFFSET + 17.8
        )
        .to(
          sec2CountdownRef.current,
          { y: 0, scale: 1, opacity: 1, duration: 4.1, ease: "power2.out" },
          INTRO_OFFSET + 18.4
        )
        .to(
          sec2CueRef.current,
          { y: 0, opacity: 1, duration: 3.0, ease: "power2.out" },
          INTRO_OFFSET + 19.9
        );
    }, pinStageRef);

    ScrollTrigger.refresh();

    return () => {
      pinTriggerRef.current = null;
      awakeningImpactFiredRef.current = false;
      awakeningFxRef.current?.clear();
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const handleEnterSecondSection = () => {
    const trig = pinTriggerRef.current;
    if (trig) {
      const totalDur = INTRO_OFFSET + 25.1;
      const templeGateP = (INTRO_OFFSET + 6.8) / totalDur;
      const targetY = trig.start + (trig.end - trig.start) * templeGateP;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 1.35 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
      return;
    }
    document.getElementById("welcome-details-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleScrollToHighlights = () => {
    const el = document.getElementById("welcome-footer");
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.2 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const secondSectionInner = (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center text-center">
      {/* Carved Runestone 9-slice Card (matched to sbg.jpg stone & jade runes, unstretched) */}
      <div
        ref={sec2CardRef}
        className="runestone-frame w-full"
      >
        <div aria-hidden="true" className="runestone-slab" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 bg-[#060c0e]/42"
        />
        <div className="relative z-10 flex flex-col items-center px-3 py-5 sm:px-6 sm:py-7 md:px-8 md:py-8">
          {/* TCE Banner + Circular Shrishti Emblem above TRACES'27 heading */}
          <div className="mb-4 flex flex-wrap items-center justify-center gap-3 sm:mb-5 sm:gap-4">
            <div className="rounded-xl bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.55)] ring-1 ring-[#D4B074]/45 sm:px-4 sm:py-2">
              <img
                src="/brand/tce-top-banner.png"
                alt="Thiagarajar College of Engineering, Madurai — NAAC A++, NIRF, IIC"
                className="h-8 w-auto object-contain sm:h-10 md:h-12"
              />
            </div>
            <img
              src="/brand/shrishti-logo.png"
              alt="Shrishti Cultural Association"
              className="h-12 w-12 shrink-0 rounded-full object-contain shadow-[0_8px_24px_rgba(0,0,0,0.65)] ring-2 ring-[#D4B074]/65 sm:h-14 sm:w-14 md:h-16 md:w-16"
            />
          </div>

          <h1 className="font-display text-base font-extrabold tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)] sm:text-lg md:text-[1.22rem] md:whitespace-nowrap lg:text-[1.58rem] xl:text-[1.95rem]">
            {BRAND.name} — {siteConfig.descriptor}
          </h1>
          <p className="mt-2.5 max-w-3xl text-[11px] leading-relaxed text-[#E2E8F0] drop-shadow-[0_1px_6px_rgba(0,0,0,0.92)] sm:text-xs md:text-[12px] lg:text-[13.5px] xl:text-[14.5px]">
            {siteConfig.subtitle} · {siteConfig.tagline}.
          </p>

          {/* Key Details */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-[#E2E8F0] sm:mt-5 sm:gap-2.5 sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 px-3 py-1.5 sm:backdrop-blur-[2px] sm:px-3.5 sm:py-2">
              <Calendar className="h-3.5 w-3.5 text-[#7DD3FC]" />
              {siteConfig.dates.display}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 px-3 py-1.5 sm:backdrop-blur-[2px] sm:px-3.5 sm:py-2">
              <MapPin className="h-3.5 w-3.5 text-[#6EE7B7]" />
              {siteConfig.venueFull}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#6EE7B7]/55 bg-[#0b2a22]/90 px-3 py-1.5 font-semibold text-[#BFF0D5] sm:backdrop-blur-[2px] sm:px-3.5 sm:py-2">
              {REGISTRATION_FEE_DISPLAY} · All Events
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4B074]/55 bg-[#1b140d]/88 px-3 py-1.5 font-semibold text-[#FFE099] sm:backdrop-blur-[2px] sm:px-3.5 sm:py-2">
              <Users className="h-3.5 w-3.5 text-[#D4B074]" />
              {registeredCount !== null
                ? `${registeredCount} Participants Registered`
                : "Registrations Open"}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div
        ref={sec2ActionsRef}
        className="mt-5 flex flex-wrap items-center justify-center gap-2.5 will-change-transform sm:mt-7 sm:gap-3"
      >
        <a
          href={siteConfig.urls.registration}
          target="_blank"
          rel="noopener noreferrer"
          className="temple-btn-primary inline-flex h-11 items-center gap-2 rounded-lg px-6 text-xs font-semibold text-white sm:text-sm"
        >
          <span>Register Now</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          onClick={onOpenLogin}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#A1D0B5]/28 bg-[#0E191B]/88 px-5 text-xs font-semibold text-white transition-colors hover:border-[#6EE7B7] sm:backdrop-blur-sm sm:text-sm"
        >
          <LogIn className="h-4 w-4 text-[#6EE7B7]" />
          <span>{participant ? `Profile (${participant.participantId})` : "Participant Login"}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigatePage("events")}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#6EE7B7]/45 bg-[#101E20]/82 px-5 text-xs font-semibold text-[#BFF0D5] transition-colors hover:bg-[#6EE7B7]/12 sm:backdrop-blur-sm sm:text-sm"
        >
          <span>Explore Events</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Monumental Live Countdown */}
      <div ref={sec2CountdownRef} className="mt-5 flex flex-col items-center gap-2.5 will-change-transform sm:mt-7 sm:gap-3.5">
        <p className="font-mono-hud text-xs font-semibold tracking-[0.25em] text-[#6EE7B7] uppercase">
          Countdown to Inauguration
        </p>
        <Countdown
          size="lg"
          tone="temple"
          targetIso={siteConfig.dates.startIso}
          endIso={siteConfig.dates.endIso}
        />
        <p className="mt-1.5 font-mono-hud text-[11px] text-[#A1D0B5]">
          {closed ? (
            <>Registrations Closed ({siteConfig.registrationDeadline.display})</>
          ) : (
            <>
              Deadline:{" "}
              <strong className="text-[#BFF0D5]">{siteConfig.registrationDeadline.display}</strong>{" "}
              ({daysLeftToDeadline} {daysLeftToDeadline === 1 ? "day" : "days"} left)
            </>
          )}
        </p>
      </div>
    </div>
  );

  return (
    <main className="w-full">
      {/* Pinned Parallax Stage (Section 1 scene disperses in depth -> Section 2 reveals in place) */}
      <section
        ref={pinStageRef}
        aria-label={`${BRAND.name} intro`}
        style={{ backgroundColor: "#060914" }}
        className="relative h-[100dvh] w-full overflow-hidden"
      >
        <div
          style={{
            width: "max(100%, 177.7778dvh)",
            height: "max(100%, 56.25vw)",
          }}
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 select-none"
        >
          {/* Sky Layer: Starry Night Sky + Blinking Stars + Drifting Clouds */}
          <div ref={skyParallaxRef} className="pointer-events-none absolute inset-0 z-0">
            <img
              src={siteConfig.logos.heroBg}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="absolute inset-0 z-0 h-full w-full object-fill brightness-[1.12]"
            />
            <SkyAtmosphere />
          </div>

          {/* Logo Layer: Original TRACES Logo rises from behind transparent mountain ridge */}
          <div
            ref={awakeningTitleRef}
            style={{
              bottom: "45.8%",
              width: "min(64%, 92vw)",
              filter: "brightness(0.86) saturate(0.92) contrast(1.02)",
            }}
            className="absolute left-1/2 z-10 -translate-x-1/2 will-change-transform"
          >
            <TracesLogoAssembly fillContainer />
          </div>

          {/* Mountain Foreground Layer */}
          <div ref={mountainParallaxRef} className="pointer-events-none absolute inset-0 z-20">
            <img
              src={siteConfig.logos.mountainFg}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-full w-full object-fill brightness-[1.08]"
            />
          </div>

          {/* Stone Altar Pedestal Layer */}
          <div ref={stoneParallaxRef} className="pointer-events-none absolute inset-0 z-[25]">
            <img
              src={siteConfig.logos.stoneFg}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="traces-stone-rise h-full w-full object-fill brightness-[1.10]"
            />
          </div>

          {/* Contact shadow sitting directly on top slab of /brand/stone.png */}
          <div
            ref={awakeningShadowRef}
            aria-hidden="true"
            className="awakening-contact-shadow"
          />

          {/* Engraved pedestal crack energy & TRACES handprint glow */}
          <div ref={awakeningPedestalFxRef} className="awakening-pedestal-fx">
            <PedestalEnergySvg
              cracksRef={awakeningCracksRef}
              handprintRef={awakeningHandprintRef}
            />
          </div>

          {/* Perspective elliptical impact shockwave */}
          <div
            ref={awakeningShockwaveRef}
            aria-hidden="true"
            className="awakening-shockwave"
          />

          {/* Scroll-controlled pure black veil with radial illumination expanding from pedestal */}
          {!reducedMotion ? (
            <div
              ref={awakeningMaskRef}
              aria-hidden="true"
              className="awakening-dark-mask"
            />
          ) : null}

          {/* Photorealistic Mjölnir resting flush on the upper slab of /brand/stone.png */}
          <div
            ref={awakeningMjolnirRef}
            aria-hidden="true"
            className="awakening-mjolnir-wrap"
          >
            <img
              src="/assets/home/awakening/mjolnir.jpg"
              alt=""
              draggable={false}
              className="awakening-mjolnir-img"
            />
          </div>
        </div>

        {/* Dedicated procedural lightning & impact fragment canvas for Awakening */}
        {!reducedMotion ? <AwakeningFxCanvas controllerRef={awakeningFxRef} /> : null}

        {/* Bottom edge gradient on initial scene */}
        <div
          ref={fadeBottomRef}
          aria-hidden="true"
          style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28"
        />

        {/* Subtle Scroll Cue shown on the initial black screen before scrolling begins */}
        {!reducedMotion ? (
          <div
            ref={awakeningHintRef}
            aria-live="polite"
            className="pointer-events-none absolute inset-x-0 top-1/2 z-[34] flex -translate-y-1/2 flex-col items-center justify-center px-6 text-center select-none will-change-transform"
          >
            <div className="awakening-scroll-hint flex flex-col items-center gap-3">
              <p className="font-mono-hud text-[11px] font-medium tracking-[0.34em] text-[#9BE8FF] uppercase drop-shadow-[0_0_16px_rgba(0,191,255,0.55)] sm:text-xs">
                Scroll down
              </p>
              <span
                aria-hidden="true"
                className="h-px w-20 bg-gradient-to-r from-transparent via-[#7DEBFF]/70 to-transparent"
              />
              <ChevronDown
                className="awakening-scroll-hint-chevron h-5 w-5 text-[#7DEBFF]/90 drop-shadow-[0_0_10px_rgba(0,191,255,0.75)]"
                aria-hidden="true"
              />
            </div>
          </div>
        ) : null}

        {/* Subtle Scroll Cue on Section 1 */}
        {!reducedMotion ? (
          <button
            ref={sec1CueRef}
            type="button"
            onClick={handleEnterSecondSection}
            aria-label="Scroll to enter the temple gate"
            className="absolute bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.25rem))] left-1/2 z-30 inline-flex -translate-x-1/2 cursor-pointer flex-col items-center gap-0.5 text-[11px] font-medium tracking-[0.22em] text-[#CBD5E1]/80 uppercase transition-colors hover:text-[#67E8F9] sm:bottom-6"
          >
            <span>Scroll</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        {/* Festival Information & Countdown (relocated after IT'S TCE FEST, directly above Footer) */}
        {!reducedMotion ? (
          <div
            ref={sec2LayerRef}
            className="pointer-events-none absolute inset-0 z-[60] flex flex-col items-center justify-center px-4 pt-16 pb-16 sm:px-8 sm:pt-20 sm:pb-6"
          >
            <div
              ref={sec2BgRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 overflow-hidden will-change-transform"
            >
              <img
                src={siteConfig.logos.sec2Bg}
                alt=""
                draggable={false}
                className="h-full w-full object-cover object-center select-none"
              />
              <Sec2RuneTwinkle />
              <div className="sec2-bg-scrim absolute inset-0" />
              <div
                style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
                className="absolute inset-x-0 bottom-0 h-28"
              />
            </div>
            {secondSectionInner}

            <button
              ref={sec2CueRef}
              type="button"
              onClick={handleScrollToHighlights}
              aria-label="Scroll down to highlights"
              className="mt-4 inline-flex shrink-0 cursor-pointer flex-col items-center gap-0.5 text-[11px] font-medium tracking-wider text-[#A1D0B5] uppercase transition-colors hover:text-[#6EE7B7] sm:mt-5"
            >
              <span>Highlights</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* THE ASCENSION OF ASGARD — Mythic Night TCE Building, golden energy streams & sky-assembled "IT'S TCE FEST" */}
        {!reducedMotion ? (
          <div
            ref={buildingBgRef}
            aria-hidden="true"
            className="asgard-sky-extension pointer-events-none absolute inset-0 z-[52] overflow-hidden will-change-transform"
          >
            {/* Extended night starfield revealed seamlessly during Phase 03 camera pullback */}
            <div className="pointer-events-none absolute inset-0 opacity-70 mix-blend-screen">
              <SkyAtmosphere />
            </div>

            {/* Camera pullback wrapper (shifts downward to reveal open sky above dome finial with zero edge seams) */}
            <div
              ref={asgardCamRef}
              className="absolute inset-0 will-change-transform"
              style={{ transformOrigin: "50% 62%" }}
            >
              {/* 16:9 aligned wrapper so building, dome, terrace masks & energy paths stay pixel-locked at any screen size */}
              <div
                className="relative"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "max(100vw, 177.778vh)",
                  height: "max(56.25vw, 100vh)",
                }}
              >
                {/* Layer 1: Full night sky, snow peaks & temple building */}
                <img
                  src="/brand/tce-mythic-building.jpg"
                  alt="Thiagarajar College of Engineering — Mythic Night Sanctuary"
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none"
                />

                {/* Lightweight top edge gradient blend (replaces expensive per-frame CSS mask-image during pullback) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[14%]"
                  style={{
                    background:
                      "linear-gradient(to bottom, #050a14 0%, rgba(5, 10, 20, 0.55) 45%, transparent 100%)",
                  }}
                />

                {/* Temporary subtle darkening overlay that lifts during Phase 01 awakening */}
                <div
                  ref={asgardDimRef}
                  className="pointer-events-none absolute inset-0 bg-[#050A14]"
                  style={{ opacity: 0.28 }}
                />

                {/* Layer 3: Foreground building cutout */}
                <img
                  src="/brand/tce-mythic-building-fg.png"
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none"
                />

                {/* Layer 4: Architectural golden energy streams, dome glow, sphere & vertical Odinforce beam */}
                <AsgardEnergySvg refsObj={asgardEnergyRef} />

                {/* Layer 5: Subtle flickering amber glow on the 4 courtyard braziers */}
                {[
                  { left: "22.2%", top: "77.2%", delay: "0s" },
                  { left: "37.0%", top: "80.8%", delay: "0.6s" },
                  { left: "63.0%", top: "80.8%", delay: "1.1s" },
                  { left: "77.8%", top: "77.2%", delay: "0.35s" },
                ].map((t, idx) => (
                  <span
                    key={idx}
                    className="sec2-orb-dot pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                    style={
                      {
                        left: t.left,
                        top: t.top,
                        width: "4.5%",
                        height: "7%",
                        background:
                          "radial-gradient(circle, rgba(255,196,86,0.58) 0%, rgba(245,130,32,0.22) 55%, transparent 80%)",
                        "--dur": "2.2s",
                        "--delay": t.delay,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            </div>

            {/* Deterministic golden dust, terrace sparks & dome-tip convergence particles */}
            <AsgardParticlesCanvas controllerRef={asgardParticlesRef} />

            {/* Three-group terrace-masked title + TCE outline->fill + final sky assembly */}
            <AsgardTitleOverlay refsObj={asgardTitleRef} />

            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-56"
              style={{
                backgroundImage:
                  "linear-gradient(to bottom, transparent 0%, rgba(6, 8, 7, 0.52) 48%, rgba(6, 8, 7, 0.92) 82%, #060807 100%)",
              }}
            />
          </div>
        ) : null}

        {/* Phase 4 Foreground: Outer Temple Portal Frame + Sliding Inner Double Doors that zoom in */}
        {!reducedMotion ? (
          <div
            ref={portalStageRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[54] overflow-hidden will-change-transform"
            style={{ transformOrigin: "50% 55%" }}
          >
            <div
              className="relative"
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "max(100vw, 177.778vh)",
                height: "max(56.25vw, 100vh)",
              }}
            >
              {/* Inner Carved Double Door Leaves clipped strictly to the doorway opening */}
              <div
                className="absolute overflow-hidden"
                style={{
                  left: "38.6%",
                  top: "28.4%",
                  width: "22.8%",
                  height: "54.1%",
                }}
              >
                <img
                  ref={innerLeafLeftRef}
                  src="/brand/temple-door-left.png"
                  alt=""
                  draggable={false}
                  className="absolute inset-y-0 left-0 h-full w-1/2 select-none will-change-transform"
                />
                <img
                  ref={innerLeafRightRef}
                  src="/brand/temple-door-right.png"
                  alt=""
                  draggable={false}
                  className="absolute inset-y-0 right-0 h-full w-1/2 select-none will-change-transform"
                />
              </div>

              {/* Outer carved rune-pillar temple wall frame with transparent doorway */}
              <img
                src="/brand/temple-door-frame.png"
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full select-none"
              />
            </div>
          </div>
        ) : null}

        {/* Phase 3: Dark Mythic Temple Double Doors closing OVER Section 2 from full left & right */}
        {!reducedMotion ? (
          <div
            ref={doorCloseLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[55] overflow-hidden"
          >
            {/* Full-viewport 16:9 aligned wrapper so the glowing center seam matches the EXACT door height */}
            <div
              className="relative"
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "max(100vw, 177.778vh)",
                height: "max(56.25vw, 100vh)",
              }}
            >
              {/* Left Carved Mythic Door Half (no center drop-shadow so lintel & floor meet seamlessly) */}
              <div
                ref={doorLeftRef}
                className="absolute inset-y-0 left-0 overflow-hidden will-change-transform"
                style={{ width: "calc(50% + 1px)" }}
              >
                <div
                  className="h-full w-full bg-no-repeat"
                  style={{
                    backgroundImage: "url('/brand/temple-door.jpg')",
                    backgroundSize: "200% 100%",
                    backgroundPosition: "0% 50%",
                  }}
                />
              </div>

              {/* Right Carved Mythic Door Half */}
              <div
                ref={doorRightRef}
                className="absolute inset-y-0 right-0 w-1/2 overflow-hidden will-change-transform"
              >
                <div
                  className="h-full w-full bg-no-repeat"
                  style={{
                    backgroundImage: "url('/brand/temple-door.jpg')",
                    backgroundSize: "200% 100%",
                    backgroundPosition: "100% 50%",
                  }}
                />
              </div>

              {/* Glowing Jade & Antique-Gold Vertical Seam strictly at the INNER DOOR height (28.4%..82.5%) */}
              <div ref={doorSeamRef} className="absolute inset-0">
                <div
                  className="absolute left-1/2 w-[3.5px] -translate-x-1/2 rounded-full"
                  style={{
                    top: "28.4%",
                    height: "54.1%",
                    background:
                      "linear-gradient(180deg, rgba(110,231,183,0.35) 0%, #D1FAE5 18%, #FFD166 52%, #6EE7B7 86%, rgba(15,107,86,0.5) 100%)",
                    boxShadow:
                      "0 0 14px 4px rgba(110, 231, 183, 0.82), 0 0 34px 10px rgba(212, 176, 116, 0.42)",
                  }}
                />
                {/* Soft light spill on the threshold right beneath the closed doors */}
                <div
                  className="absolute left-1/2 h-[8%] w-[24%] -translate-x-1/2 rounded-full blur-xl"
                  style={{
                    top: "81.5%",
                    background:
                      "radial-gradient(ellipse at 50% 25%, rgba(110, 231, 183, 0.55) 0%, rgba(212, 176, 116, 0.22) 50%, transparent 80%)",
                  }}
                />
              </div>
            </div>

            {/* Classic Mythic Editorial Caption — centered safe-area top on mobile, left wall on desktop */}
            <div
              ref={doorCaptionRef}
              className="absolute inset-x-5 top-[14%] text-center md:inset-x-auto md:top-1/2 md:left-[6%] md:max-w-[260px] md:-translate-y-1/2 md:text-left"
            >
              <p className="font-mono-hud text-[10px] font-semibold tracking-[0.26em] text-[#6EE7B7] uppercase">
                {BRAND.name} · Madurai
              </p>
              <h3 className="mt-2 font-display text-xl leading-tight font-bold text-[#F2ECE1] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] sm:text-2xl md:mt-3 lg:text-3xl">
                Two days.
                <br />
                Nine clubs.
                <br />
                One arena.
              </h3>
              <p className="mt-3 font-mono-hud text-[10px] tracking-[0.22em] text-[#D4B074] uppercase md:mt-4">
                Scroll To Enter
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {/* Reduced-motion fallback: static full-viewport Section 2 stacked cleanly */}
      {reducedMotion ? (
        <section
          id="welcome-details-section"
          className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 pt-20 pb-20 sm:px-8 sm:pt-24"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <img
              src={siteConfig.logos.sec2Bg}
              alt=""
              draggable={false}
              className="h-full w-full object-cover object-center select-none"
            />
            <Sec2RuneTwinkle />
            <div className="sec2-bg-scrim absolute inset-0" />
            <div
              style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
              className="absolute inset-x-0 bottom-0 h-28"
            />
          </div>
          {secondSectionInner}
          <button
            type="button"
            onClick={handleScrollToHighlights}
            aria-label="Scroll down to highlights"
            className="mt-4 inline-flex shrink-0 flex-col items-center gap-0.5 text-[11px] font-medium tracking-wider text-[#A1D0B5] uppercase transition-colors hover:text-[#6EE7B7] sm:mt-5"
          >
            <span>Highlights</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      ) : null}

      {/* Gothic Welcome Page Footer blended seamlessly into the bottom of the mythic TCE building */}
      <footer
        id="welcome-footer"
        className="relative z-20 -mt-20 overflow-hidden pt-20 pb-24 text-center sm:-mt-24 sm:pt-24 sm:pb-24"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(6, 8, 7, 0) 0%, rgba(6, 8, 7, 0.78) 28%, #060807 52%, #060807 100%)",
        }}
      >
        {/* Giant subtle medieval serif watermark stretching behind the footer content */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[56%] -translate-y-1/2 select-none font-display text-[clamp(4.8rem,15vw,13rem)] leading-none font-black tracking-[0.06em] whitespace-nowrap text-white/[0.06] uppercase"
        >
          TRACES’27
        </span>

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 sm:px-8">
          {/* Social / Quick Links Icon Row */}
          <div className="flex items-center justify-center gap-6 text-[#D8DEE0]">
            <a
              href={siteConfig.contact.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="transition hover:scale-110 hover:text-[#6EE7B7]"
            >
              <Instagram className="h-5 w-5" />
            </a>
            <a
              href={`mailto:${siteConfig.contact.email}`}
              aria-label="Email"
              className="transition hover:scale-110 hover:text-[#D4B074]"
            >
              <Mail className="h-5 w-5" />
            </a>
            <a
              href={siteConfig.contact.enquiryPhone.tel}
              aria-label="Phone"
              className="transition hover:scale-110 hover:text-[#6EE7B7]"
            >
              <Phone className="h-5 w-5" />
            </a>
            <button
              type="button"
              onClick={() => onNavigatePage("contact")}
              aria-label="Campus & Stay"
              className="cursor-pointer transition hover:scale-110 hover:text-[#D4B074]"
            >
              <MapPin className="h-5 w-5" />
            </button>
          </div>

          {/* Credits Line: The Mortals Behind the Myth — AJAY × GOKUL */}
          <div className="mt-6 flex flex-col items-center">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-px w-8 bg-gradient-to-r from-transparent to-[#D4B074]/70 sm:w-12"
              />
              <p className="font-mono-hud text-[10px] font-semibold tracking-[0.34em] text-[#A9B8B1] uppercase sm:text-[11px]">
                The Mortals Behind the Myth
              </p>
              <span
                aria-hidden="true"
                className="h-px w-8 bg-gradient-to-l from-transparent to-[#D4B074]/70 sm:w-12"
              />
            </div>

            <p className="mt-2.5 flex items-center justify-center gap-3 font-display text-2xl font-black tracking-[0.2em] uppercase sm:gap-4 sm:text-3xl md:text-[2.15rem]">
              <span
                style={{
                  backgroundImage:
                    "linear-gradient(180deg, #FFF7DC 0%, #E4C076 48%, #9B7436 100%)",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                  filter:
                    "drop-shadow(0 4px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px rgba(212, 176, 116, 0.36))",
                }}
              >
                Ajay
              </span>
              <span
                aria-hidden="true"
                className="font-sans text-xl font-light text-[#6EE7B7] sm:text-2xl"
                style={{
                  textShadow:
                    "0 0 14px rgba(110, 231, 183, 0.85), 0 0 28px rgba(15, 107, 86, 0.55)",
                }}
              >
                ×
              </span>
              <span
                style={{
                  backgroundImage:
                    "linear-gradient(180deg, #FFF7DC 0%, #E4C076 48%, #9B7436 100%)",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                  filter:
                    "drop-shadow(0 4px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px rgba(212, 176, 116, 0.36))",
                }}
              >
                Gokul
              </span>
            </p>
          </div>

          {/* Official Enquiry Contact */}
          <div className="mt-8 flex w-full max-w-4xl justify-center">
            <div className="text-center">
              <p className="font-display text-base font-bold tracking-wide text-[#F2ECE1] sm:text-lg">
                Enquiry Desk
              </p>
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="mt-1 inline-block font-mono-hud text-sm tracking-wider text-[#CFD9D2] transition hover:text-[#6EE7B7]"
              >
                {siteConfig.contact.enquiryPhone.display}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
