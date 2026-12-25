import { type CSSProperties, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowRight, Calendar, ChevronDown, ExternalLink, Instagram, LogIn, Mail, MapPin, Phone, Users } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import { BifrostCountdown } from "@/components/visual/BifrostCountdown";
import { BifrostEnvironment } from "@/components/visual/BifrostEnvironment";
import { visualConfig } from "@/config/visual";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { SkyAtmosphere } from "@/components/SkyAtmosphere";
import { TracesLogoAssembly } from "@/components/TracesLogoAssembly";
import { AwakeningFxCanvas, type FxController } from "@/components/home/awakening/AwakeningFxCanvas";
import { AsgardEnergySvg, type AsgardEnergyRefs } from "@/components/home/asgard/AsgardEnergySvg";
import {
  AsgardParticlesCanvas,
  type AsgardParticlesController,
} from "@/components/home/asgard/AsgardParticlesCanvas";
import { AsgardTitleOverlay, type AsgardTitleRefs } from "@/components/home/asgard/AsgardTitleOverlay";
import {
  ForgingParticlesCanvas,
  type ForgingParticlesController,
} from "@/components/home/forging/ForgingParticlesCanvas";
import { TceBlueprintSvg, type TceBlueprintRefs } from "@/components/home/forging/TceBlueprintSvg";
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
  const [homeScrollReady, setHomeScrollReady] = useState(false);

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
  const awakeningHintRef = useRef<HTMLDivElement | null>(null);
  const awakeningFxRef = useRef<FxController | null>(null);
  const awakeningImpactFiredRef = useRef(false);

  const sec2LayerRef = useRef<HTMLDivElement | null>(null);
  const sec2BgRef = useRef<HTMLDivElement | null>(null);
  const sec2CardRef = useRef<HTMLDivElement | null>(null);
  const sec2ActionsRef = useRef<HTMLDivElement | null>(null);
  const sec2CountdownRef = useRef<HTMLDivElement | null>(null);
  const sec2CueRef = useRef<HTMLButtonElement | null>(null);
  const buildingBgRef = useRef<HTMLDivElement | null>(null);
  const asgardCamRef = useRef<HTMLDivElement | null>(null);
  const asgardDimRef = useRef<HTMLDivElement | null>(null);
  const tceBottomFocusRef = useRef<HTMLDivElement | null>(null);
  const tceDomeEmphasisRef = useRef<HTMLDivElement | null>(null);
  // THE FORGING OF TCE refs (replaces obsolete temple doors, shares buildingBgRef & asgardCamRef)
  const forgingRevealRef = useRef<HTMLDivElement | null>(null);
  const forgingSvgRef = useRef<SVGSVGElement | null>(null);
  const forgingFrontierRef = useRef<HTMLDivElement | null>(null);
  const forgingCaptionRef = useRef<HTMLDivElement | null>(null);
  const forgingBlueprintRef = useRef<TceBlueprintRefs>({
    guidelines: [],
    foundation: [],
    leftWing: [],
    rightWing: [],
    centralTower: [],
    dome: [],
  });
  const forgingParticlesRef = useRef<ForgingParticlesController | null>(null);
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
      gsap.set(fadeBottomRef.current, { opacity: 0 });
      gsap.set(sec1CueRef.current, { opacity: 0, y: 0 });
      gsap.set(awakeningHintRef.current, { opacity: 1, y: 0 });

      gsap.set(sec2BgRef.current, { opacity: 0, scale: 1.1 });
      gsap.set(sec2CardRef.current, { opacity: 0, y: 80, scale: 0.9 });
      gsap.set(sec2ActionsRef.current, { opacity: 0, y: 115, scale: 0.92 });
      gsap.set(sec2CountdownRef.current, { opacity: 0, y: 145, scale: 0.9 });
      gsap.set(sec2CueRef.current, { opacity: 0, y: 24 });
      // Init THE FORGING OF TCE (blueprint concealed, real building clipped hidden until Phase 06)
      // Full building reveal starts at natural brightness (all darkening overlays strictly at opacity 0)
      gsap.set(buildingBgRef.current, { opacity: 0, scale: 1 });
      gsap.set(asgardCamRef.current, { scale: 1, yPercent: 0, transformOrigin: "50% 30%" });
      gsap.set(asgardDimRef.current, { opacity: 0 });
      gsap.set(tceBottomFocusRef.current, { opacity: 0 });
      gsap.set(tceDomeEmphasisRef.current, { opacity: 0 });
      gsap.set(forgingRevealRef.current, { clipPath: "inset(0 0 0 100%)" });
      gsap.set(forgingSvgRef.current, { clipPath: "inset(0 0% 0 0)", opacity: 0 });
      gsap.set(forgingFrontierRef.current, { left: "100%", opacity: 0 });
      gsap.set(forgingCaptionRef.current, { opacity: 0, y: 24 });

      const initBlueprintGroup = (els: SVGGeometryElement[]) => {
        els.forEach((el) => {
          if (!el || typeof el.getTotalLength !== "function") return;
          const len = el.getTotalLength() || 240;
          gsap.set(el, { strokeDasharray: `${len} ${len}`, strokeDashoffset: len, opacity: 0 });
        });
      };
      initBlueprintGroup(forgingBlueprintRef.current.guidelines);
      initBlueprintGroup(forgingBlueprintRef.current.foundation);
      initBlueprintGroup(forgingBlueprintRef.current.leftWing);
      initBlueprintGroup(forgingBlueprintRef.current.rightWing);
      initBlueprintGroup(forgingBlueprintRef.current.centralTower);
      initBlueprintGroup(forgingBlueprintRef.current.dome);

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

      let tlRef: gsap.core.Timeline | null = null;

      const tl = gsap.timeline({
        scrollTrigger: {
          id: "traces-home-cinematic",
          trigger: stage,
          start: "top top",
          end: () =>
            "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 7.2 : 8.6)),
          pin: true,
          scrub: true,
          pinSpacing: true,
          refreshPriority: 10,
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

            // Drive deterministic golden particles for THE FORGING OF TCE (t = 19.6 -> 27.2)
            const forgingP = gsap.utils.clamp(0, 1, (t - (INTRO_OFFSET + 1.6)) / 7.6);
            forgingParticlesRef.current?.setProgress(forgingP);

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
          mountainParallaxRef.current,
          { yPercent: 48, scale: 1.26, opacity: 0, duration: 5.6, ease: "power1.inOut" },
          INTRO_OFFSET + 0.35
        );

      // ====================================================================
      // THE FORGING OF TCE (replaces obsolete temple doors)
      // Normalised 0 -> 1 child timeline mounted at INTRO_OFFSET + 1.6 with
      // duration 7.6 — ends cleanly at +9.2 where Ascension of Asgard begins.
      // ====================================================================
      const forgingTimeline = gsap.timeline({ defaults: { ease: "none" } });
      const bp = forgingBlueprintRef.current;

      forgingTimeline
        .addLabel("awakening", 0)
        .addLabel("foundation", 0.1)
        .addLabel("construction", 0.25)
        .addLabel("crown", 0.45)
        .addLabel("blueprint", 0.55)
        .addLabel("transformation", 0.65)
        .addLabel("finalAwakening", 0.9)
        .addLabel("complete", 1);

      // Phase 01 (0.00 -> 0.10): Scene awakens + editorial caption rises in
      forgingTimeline
        .to(buildingBgRef.current, { opacity: 1, duration: 0.1, ease: "power1.out" }, 0)
        .to(forgingSvgRef.current, { opacity: 1, duration: 0.06 }, 0.02)
        .to(forgingCaptionRef.current, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, 0.02)
        // Phase 02 (0.10 -> 0.25): Engineering guidelines & foundation
        .to(
          bp.guidelines,
          { strokeDashoffset: 0, opacity: 0.52, duration: 0.13, stagger: 0.008, ease: "power1.inOut" },
          0.08
        )
        .to(
          bp.foundation,
          { strokeDashoffset: 0, opacity: 1, duration: 0.13, stagger: 0.01, ease: "power1.inOut" },
          0.11
        )
        // Phase 03 (0.25 -> 0.45): Left & right wings rise symmetrically
        .to(
          bp.leftWing,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, stagger: 0.0035, ease: "power1.inOut" },
          0.25
        )
        .to(
          bp.rightWing,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, stagger: 0.0035, ease: "power1.inOut" },
          0.25
        )
        // Phase 04 (0.45 -> 0.55): Central tower & Crown Dome
        .to(
          bp.centralTower,
          { strokeDashoffset: 0, opacity: 1, duration: 0.09, stagger: 0.005, ease: "power1.inOut" },
          0.42
        )
        .to(
          bp.dome,
          { strokeDashoffset: 0, opacity: 1, duration: 0.09, stagger: 0.006, ease: "power2.out" },
          0.48
        )
        // Phase 05 (0.55 -> 0.65): Completed golden blueprint appreciation hold
        .to(bp.guidelines, { opacity: 0.24, duration: 0.08 }, 0.56)
        // Phase 06 (0.65 -> 0.90): Right-to-left golden energy transformation into REAL TCE building
        .to(forgingFrontierRef.current, { opacity: 1, duration: 0.03 }, 0.65)
        .to(
          forgingFrontierRef.current,
          { left: "0%", duration: 0.25, ease: "power1.inOut" },
          0.65
        )
        .to(
          forgingRevealRef.current,
          { clipPath: "inset(0 0 0 0%)", duration: 0.25, ease: "power1.inOut" },
          0.65
        )
        .to(
          forgingSvgRef.current,
          { clipPath: "inset(0 100% 0 0)", duration: 0.25, ease: "power1.inOut" },
          0.65
        )
        // Phase 07 (0.90 -> 1.00): Frontier dissolves, caption exits, pure realistic TCE building ready for Asgard Ascension
        .to(forgingFrontierRef.current, { opacity: 0, duration: 0.06 }, 0.89)
        .to(forgingSvgRef.current, { opacity: 0, duration: 0.06 }, 0.89)
        .to(forgingCaptionRef.current, { opacity: 0, y: -18, duration: 0.08, ease: "power1.in" }, 0.88)
        .to({}, { duration: 0.05 }, 0.95);

      forgingTimeline.duration(7.6);
      tl.add(forgingTimeline, INTRO_OFFSET + 1.6);

      // ====================================================================
      // POST-BLUEPRINT: Full Building Appreciation -> Cinematic Dome Focus ->
      // IT'S TCE FEST (normalised 0 -> 1 child timeline)
      // Mounted at INTRO_OFFSET + 9.2 with duration 7.0 (ends at +16.2 right
      // before Festival Information & Countdown enters).
      // ====================================================================
      const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
      const focusTargetScale = isMobileViewport ? 1.04 : 1.07;
      const focusMidScale = isMobileViewport ? 1.02 : 1.035;

      const ascensionTimeline = gsap.timeline({ defaults: { ease: "none" } });
      ascensionTimeline
        .addLabel("buildingRevealComplete", 0)
        .addLabel("buildingAppreciation", 0)
        .addLabel("domeFocusStart", 0.20)
        .addLabel("titleRiseStart", 0.42)
        .addLabel("domeFocusComplete", 0.90)
        .addLabel("complete", 1);

      // 0.00 -> 0.20: Full TCE Building Appreciation Hold (100% natural lighting, zero overlays, scale 1)
      ascensionTimeline
        .set(tceBottomFocusRef.current, { opacity: 0 }, 0)
        .set(tceDomeEmphasisRef.current, { opacity: 0 }, 0)
        .set(asgardDimRef.current, { opacity: 0 }, 0)
        .to({}, { duration: 0.20 }, 0)

        // 0.20 -> 0.42: Cinematic Dome Focus begins — lower building gradually darkens, subtle camera push towards dome
        .to(
          tceBottomFocusRef.current,
          { opacity: 0.55, duration: 0.22, ease: "sine.inOut" },
          "domeFocusStart"
        )
        .to(
          asgardCamRef.current,
          { scale: focusMidScale, duration: 0.22, ease: "sine.inOut" },
          "domeFocusStart"
        )
        .to(
          tceDomeEmphasisRef.current,
          { opacity: 0.65, duration: 0.22, ease: "sine.inOut" },
          "domeFocusStart"
        )
        .to(
          asgardEnergyRef.current.terraceLeft,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, ease: "power1.inOut" },
          0.26
        )
        .to(
          asgardEnergyRef.current.terraceRight,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, ease: "power1.inOut" },
          0.26
        )

        // 0.42 -> 0.86: Lower building reaches full cinematic shadow while camera subtly settles towards dome & opens sky
        .to(
          tceBottomFocusRef.current,
          { opacity: 1, duration: 0.44, ease: "sine.inOut" },
          "titleRiseStart"
        )
        .to(
          asgardCamRef.current,
          { scale: focusTargetScale, yPercent: isMobileViewport ? 10 : 14, duration: 0.44, ease: "sine.inOut" },
          "titleRiseStart"
        )
        .to(
          tceDomeEmphasisRef.current,
          { opacity: 1, duration: 0.44, ease: "sine.inOut" },
          "titleRiseStart"
        )

        // IT'S & FEST emerge from behind the terrace once darkening is visibly underway (~55%)
        .to(
          asgardTitleRef.current.itsGroup,
          { opacity: 1, duration: 0.04 },
          "titleRiseStart"
        )
        .to(
          asgardTitleRef.current.itsGroup,
          { yPercent: 0, scale: 1, rotationX: 0, duration: 0.22, ease: "power2.inOut" },
          "titleRiseStart"
        )
        .fromTo(
          asgardTitleRef.current.itsLetters,
          { y: 18 },
          { y: 0, duration: 0.13, stagger: 0.012, ease: "power2.out" },
          0.44
        )
        .to(
          asgardTitleRef.current.festGroup,
          { opacity: 1, duration: 0.04 },
          0.43
        )
        .to(
          asgardTitleRef.current.festGroup,
          { yPercent: 0, scale: 1, rotationX: 0, duration: 0.22, ease: "power2.inOut" },
          0.43
        )
        .fromTo(
          asgardTitleRef.current.festLetters,
          { y: 18 },
          { y: 0, duration: 0.13, stagger: 0.012, ease: "power2.out" },
          0.45
        )

        // Golden energy climbs tower to dome tip
        .to(
          asgardEnergyRef.current.climbLeft,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, ease: "power1.inOut" },
          0.52
        )
        .to(
          asgardEnergyRef.current.climbRight,
          { strokeDashoffset: 0, opacity: 1, duration: 0.16, ease: "power1.inOut" },
          0.52
        )
        .to(
          asgardEnergyRef.current.domeGlow,
          { opacity: 0.72, duration: 0.14, ease: "power1.out" },
          0.56
        )
        .to(
          asgardEnergyRef.current.sphere,
          { opacity: 0.9, scale: 1, duration: 0.07, ease: "power2.out" },
          0.64
        )

        // TCE outline -> fill above dome tip
        .to(
          asgardEnergyRef.current.beam,
          { opacity: 0.75, scaleY: 1, duration: 0.07, ease: "power2.out" },
          0.66
        )
        .to(
          asgardEnergyRef.current.shock,
          { opacity: 0.75, scale: 4.2, duration: 0.09, ease: "power2.out" },
          0.66
        )
        .to(
          asgardEnergyRef.current.shock,
          { opacity: 0, duration: 0.05 },
          0.73
        )
        .to(
          asgardTitleRef.current.tceGroup,
          { opacity: 1, scale: 1, duration: 0.12, ease: "power2.out" },
          0.68
        )
        .to(
          asgardTitleRef.current.tceOutline,
          { opacity: 1, duration: 0.05, ease: "none" },
          0.68
        )
        .to(
          asgardTitleRef.current.tceFill,
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.09, ease: "power2.inOut" },
          0.71
        )
        .to(
          asgardTitleRef.current.tceOutline,
          { opacity: 0.14, duration: 0.05 },
          0.76
        )
        .to(
          asgardEnergyRef.current.beam,
          { opacity: 0, duration: 0.08, ease: "power1.inOut" },
          0.76
        )

        // Final assembly: IT'S TCE FEST cleanly above dome + subtle shine sweep
        .to(
          asgardTitleRef.current.itsGroup,
          { yPercent: -145, xPercent: 18, opacity: 0, duration: 0.08, ease: "power2.inOut" },
          0.78
        )
        .to(
          asgardTitleRef.current.festGroup,
          { yPercent: -145, xPercent: -18, opacity: 0, duration: 0.08, ease: "power2.inOut" },
          0.78
        )
        .to(
          asgardTitleRef.current.tceGroup,
          { opacity: 0, duration: 0.04 },
          0.82
        )
        .to(
          asgardTitleRef.current.assembledWrap,
          { opacity: 1, scale: 1, duration: 0.07, ease: "power2.out" },
          0.81
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0.95, duration: 0.015 },
          0.85
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { backgroundPosition: "-60% 0%", duration: 0.07, ease: "power1.inOut" },
          0.85
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0, duration: 0.02 },
          0.91
        )

        // Settle divine energy into subtle architectural rim glow
        .to(
          [
            ...asgardEnergyRef.current.terraceLeft,
            ...asgardEnergyRef.current.terraceRight,
            ...asgardEnergyRef.current.climbLeft,
            ...asgardEnergyRef.current.climbRight,
          ],
          { opacity: 0, duration: 0.09 },
          0.82
        )
        .to(
          asgardEnergyRef.current.sphere,
          { opacity: 0, scale: 0.6, duration: 0.08 },
          0.81
        )
        .to(
          asgardEnergyRef.current.domeGlow,
          { opacity: 0.22, duration: 0.09 },
          0.83
        )
        // Final cinematic composition hold (0.90 -> 1.00)
        .to({}, { duration: 0.10 }, 0.90);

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

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    setHomeScrollReady(true);

    return () => {
      setHomeScrollReady(false);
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

  const useBifrost = visualConfig.livingBifrost;

  const secondSectionInner = (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center text-center">
      {useBifrost ? (
        /* THE LIVING BIFROST (Phase 1) — Replaces image-based runestone frame */
        <div
          ref={sec2CardRef}
          className="bifrost-hero-panel w-full"
        >
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tr" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--bl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--br" />

          <div className="relative z-10 flex flex-col items-center px-4 py-6 sm:px-8 sm:py-8 md:px-10 md:py-9">
            {/* TCE Banner + Circular Shrishti Emblem above TRACES'27 heading */}
            <div className="mb-4 flex flex-wrap items-center justify-center gap-3 sm:mb-5 sm:gap-4">
              <div className="bifrost-logo-plate px-3 py-1.5 sm:px-4 sm:py-2">
                <img
                  src="/brand/tce-top-banner.png"
                  alt="Thiagarajar College of Engineering, Madurai — NAAC A++, NIRF, IIC"
                  className="h-8 w-auto object-contain sm:h-10 md:h-12"
                />
              </div>
              <img
                src="/brand/shrishti-logo.png"
                alt="Shrishti Cultural Association"
                className="h-12 w-12 shrink-0 rounded-full object-contain shadow-[0_8px_24px_rgba(0,0,0,0.65)] ring-2 ring-[#FFD580]/60 sm:h-14 sm:w-14 md:h-16 md:w-16"
              />
            </div>

            <h1 className="bifrost-title font-display text-lg font-extrabold tracking-wide sm:text-xl md:text-[1.35rem] md:whitespace-nowrap lg:text-[1.75rem] xl:text-[2.1rem]">
              {BRAND.name} — {siteConfig.descriptor}
            </h1>
            <p className="mt-2.5 max-w-3xl text-[11.5px] leading-relaxed text-[#A1B4C5] sm:text-xs md:text-[13px] lg:text-[14px] xl:text-[15px]">
              {siteConfig.subtitle} · {siteConfig.tagline}.
            </p>

            {/* Key Details */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium sm:mt-5 sm:gap-2.5 sm:text-xs">
              <span className="bifrost-chip px-3.5 py-1.5 sm:px-4 sm:py-2">
                <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" />
                {siteConfig.dates.display}
              </span>
              <span className="bifrost-chip px-3.5 py-1.5 sm:px-4 sm:py-2">
                <MapPin className="h-3.5 w-3.5 text-[#39FFD1]" />
                {siteConfig.venueFull}
              </span>
              <span className="bifrost-chip bifrost-chip--gold px-3.5 py-1.5 font-semibold sm:px-4 sm:py-2">
                {REGISTRATION_FEE_DISPLAY} · All Events
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Original Carved Runestone 9-slice Card (preserved for rollback when livingBifrost is false) */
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
            </div>
          </div>
        </div>
      )}

      {/* Primary Actions (exact same href, onClick handlers, labels & conditional states) */}
      <div
        ref={sec2ActionsRef}
        className="mt-5 flex flex-wrap items-center justify-center gap-2.5 will-change-transform sm:mt-7 sm:gap-3"
      >
        <a
          href={siteConfig.urls.registration}
          target="_blank"
          rel="noopener noreferrer"
          className={
            useBifrost
              ? "bifrost-btn-primary inline-flex h-11 items-center gap-2 px-6 text-xs font-semibold sm:text-sm"
              : "temple-btn-primary inline-flex h-11 items-center gap-2 rounded-lg px-6 text-xs font-semibold text-white sm:text-sm"
          }
        >
          <span>Register Now</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          onClick={onOpenLogin}
          className={
            useBifrost
              ? "bifrost-btn-secondary inline-flex h-11 cursor-pointer items-center gap-2 px-5 text-xs font-semibold sm:text-sm"
              : "inline-flex h-11 items-center gap-2 rounded-lg border border-[#A1D0B5]/28 bg-[#0E191B]/88 px-5 text-xs font-semibold text-white transition-colors hover:border-[#6EE7B7] sm:backdrop-blur-sm sm:text-sm"
          }
        >
          <LogIn className={`h-4 w-4 ${useBifrost ? "text-[#39FFD1]" : "text-[#6EE7B7]"}`} />
          <span>{participant ? `Profile (${participant.participantId})` : "Participant Login"}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigatePage("events")}
          className={
            useBifrost
              ? "bifrost-btn-secondary inline-flex h-11 cursor-pointer items-center gap-2 px-5 text-xs font-semibold text-[#EAFBFF] sm:text-sm"
              : "inline-flex h-11 items-center gap-2 rounded-lg border border-[#6EE7B7]/45 bg-[#101E20]/82 px-5 text-xs font-semibold text-[#BFF0D5] transition-colors hover:bg-[#6EE7B7]/12 sm:backdrop-blur-sm sm:text-sm"
          }
        >
          <span>Explore Events</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Monumental Live Countdown */}
      <div ref={sec2CountdownRef} className="mt-6 flex flex-col items-center gap-3 will-change-transform sm:mt-8 sm:gap-4">
        <p
          className={`font-mono-hud text-xs font-semibold tracking-[0.28em] uppercase ${
            useBifrost ? "text-[#39FFD1]" : "text-[#6EE7B7]"
          }`}
        >
          Countdown to Inauguration
        </p>
        {useBifrost ? (
          <BifrostCountdown
            targetIso={siteConfig.dates.startIso}
            endIso={siteConfig.dates.endIso}
          />
        ) : (
          <Countdown
            size="lg"
            tone="temple"
            targetIso={siteConfig.dates.startIso}
            endIso={siteConfig.dates.endIso}
          />
        )}
        <p className={`mt-1 font-mono-hud text-[11px] ${useBifrost ? "text-[#A1B4C5]" : "text-[#A1D0B5]"}`}>
          {closed ? (
            <>Registrations Closed ({siteConfig.registrationDeadline.display})</>
          ) : (
            <>
              Deadline:{" "}
              <strong className={useBifrost ? "text-[#FFD580]" : "text-[#BFF0D5]"}>
                {siteConfig.registrationDeadline.display}
              </strong>{" "}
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
              src="/assets/home/awakening/mjolnir.png"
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
              {useBifrost ? (
                <>
                  <BifrostEnvironment />
                  <div
                    style={{
                      backgroundImage:
                        "linear-gradient(to bottom, transparent 0%, rgba(2, 4, 8, 0.72) 78%, #020408 100%)",
                    }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
                  />
                </>
              ) : (
                <>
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
                </>
              )}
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

            {/* Camera wrapper anchored near the dome (50% 30%) so push-in keeps dome centered and full staircase visible at scale 1 */}
            <div
              ref={asgardCamRef}
              className="absolute inset-0 will-change-transform"
              style={{ transformOrigin: "50% 30%" }}
            >
              {/* 1672×941 aligned wrapper shifted slightly upward (-53.5%) so the entrance staircase & foundation remain visible during the full reveal */}
              <div
                className="relative"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -53.5%)",
                  width: "max(100vw, 177.6833vh)",
                  height: "max(56.2799vw, 100vh)",
                }}
              >
                {/* Clean midnight-blue blueprint environment shown before stone transformation */}
                <div className="forging-backdrop" aria-hidden="true" />

                {/* Realistic TCE Admin Block clipped right->left during Phase 06 (same exact asset for Ascension of Asgard) */}
                <div
                  ref={forgingRevealRef}
                  className="pointer-events-none absolute inset-0 overflow-hidden will-change-[clip-path]"
                >
                  <img
                    src="/brand/tce-admin/TCE-Admin.webp"
                    alt="Thiagarajar College of Engineering — Administrative Block"
                    draggable={false}
                    className="absolute inset-0 h-full w-full select-none"
                  />

                  {/* Lightweight top edge gradient blend */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[14%]"
                    style={{
                      background:
                        "linear-gradient(to bottom, #050a14 0%, rgba(5, 10, 20, 0.55) 45%, transparent 100%)",
                    }}
                  />

                  {/* Temporary darkening overlay kept strictly at opacity 0 during reveal */}
                  <div
                    ref={asgardDimRef}
                    className="pointer-events-none absolute inset-0 bg-[#050A14]"
                    style={{ opacity: 0 }}
                  />

                  {/* Foreground building silhouette cutout matched to TCE-Blueprint.svg (1672×941) */}
                  <svg
                    viewBox="0 0 1672 941"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full select-none"
                  >
                    <defs>
                      <clipPath id="tce-admin-building-clip">
                        <path d="M 0 941 L 0 510 L 635 510 L 635 469 L 602 404 L 639 404 L 639 382 L 705 382 L 696 341 L 729 322 L 729 310 L 743 302 Q 764 236 821 228 L 834 219 L 831 215 L 834 209 L 832 204 L 836 188 L 840 204 L 838 209 L 841 215 L 838 219 L 851 228 Q 908 236 929 302 L 943 310 L 943 322 L 976 341 L 967 382 L 1033 382 L 1033 404 L 1070 404 L 1037 469 L 1037 510 L 1672 510 L 1672 941 Z" />
                      </clipPath>
                    </defs>
                    <image
                      href="/brand/tce-admin/TCE-Admin.webp"
                      x="0"
                      y="0"
                      width="1672"
                      height="941"
                      preserveAspectRatio="none"
                      clipPath="url(#tce-admin-building-clip)"
                    />
                  </svg>
                </div>

                {/* Golden Architectural Elevation Blueprint SVG (pixel-aligned to TCE-Admin.webp) */}
                <TceBlueprintSvg refsObj={forgingBlueprintRef} svgRef={forgingSvgRef} />

                {/* Moving Golden Transformation Frontier sweeping right -> left */}
                <div ref={forgingFrontierRef} className="forging-frontier" aria-hidden="true">
                  <div className="forging-frontier__halo" />
                  <div className="forging-frontier__core" />
                  <div className="forging-frontier__ground" />
                </div>

                {/* Layer 4: Architectural golden energy streams, dome glow, sphere & vertical Odinforce beam (Ascension of Asgard) */}
                <AsgardEnergySvg refsObj={asgardEnergyRef} />

                {/* Restrained warm sunset dome emphasis (strictly opacity 0 until domeFocusStart) */}
                <div ref={tceDomeEmphasisRef} className="tce-dome-emphasis" aria-hidden="true" />

                {/* Scroll-controlled lower-building darkening overlay (strictly opacity 0 until domeFocusStart) */}
                <div ref={tceBottomFocusRef} className="tce-bottom-focus-overlay" aria-hidden="true" />
              </div>
            </div>

            {/* Deterministic golden particles for THE FORGING OF TCE */}
            <ForgingParticlesCanvas controllerRef={forgingParticlesRef} />

            {/* Deterministic golden dust, terrace sparks & dome-tip convergence particles */}
            <AsgardParticlesCanvas controllerRef={asgardParticlesRef} />

            {/* Preserved editorial caption: TWO DAYS. NINE CLUBS. ONE ARENA. */}
            <div
              ref={forgingCaptionRef}
              className="forging-caption inset-x-5 top-[12%] text-center md:inset-x-auto md:top-1/2 md:left-[6%] md:max-w-[280px] md:-translate-y-1/2 md:text-left"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(4, 9, 18, 0.58) 0%, rgba(4, 9, 18, 0.22) 60%, transparent 100%)",
                padding: "12px 16px",
                borderRadius: "12px",
              }}
            >
              <p className="font-mono-hud text-[10px] font-semibold tracking-[0.26em] text-[#6EE7B7] uppercase">
                {BRAND.name} · Madurai
              </p>
              <h3 className="mt-2 font-display text-2xl leading-tight font-bold text-[#F7F0DE] drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)] sm:text-3xl md:mt-3 lg:text-[2.1rem]">
                Two days.
                <br />
                Nine clubs.
                <br />
                One arena.
              </h3>
              <p className="mt-3 font-mono-hud text-[10px] tracking-[0.22em] text-[#FFD978] uppercase md:mt-4">
                Scroll To Enter
              </p>
            </div>

            {/* Three-group terrace-masked title + TCE outline->fill + final sky assembly */}
            <AsgardTitleOverlay refsObj={asgardTitleRef} />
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
            {useBifrost ? (
              <BifrostEnvironment />
            ) : (
              <>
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
              </>
            )}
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

      {/* Gothic Welcome Page Footer blended cleanly below the countdown */}
      <footer
        id="welcome-footer"
        className="relative z-20 overflow-hidden pt-16 pb-24 text-center sm:pt-20 sm:pb-24"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, #000000 0%, #060807 40%, #060807 100%)",
        }}
      >
        {/* Giant subtle medieval serif watermark stretching behind the footer content */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[56%] -translate-y-1/2 select-none px-2 text-center font-display text-[clamp(2.25rem,13.5vw,13rem)] leading-none font-black tracking-[0.04em] whitespace-nowrap text-white/[0.06] uppercase"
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

          {/* 3-Column Horizontal Contact Row */}
          <div className="mt-8 grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
            <div className="text-center">
              <p className="font-display text-base font-bold tracking-wide text-[#F2ECE1] sm:text-lg">
                Demo 1
              </p>
              <a
                href="tel:11111"
                className="mt-1 inline-block font-mono-hud text-sm tracking-wider text-[#CFD9D2] transition hover:text-[#6EE7B7]"
              >
                11111
              </a>
            </div>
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
            <div className="text-center">
              <p className="font-display text-base font-bold tracking-wide text-[#F2ECE1] sm:text-lg">
                Demo 2
              </p>
              <a
                href="tel:11111"
                className="mt-1 inline-block font-mono-hud text-sm tracking-wider text-[#CFD9D2] transition hover:text-[#6EE7B7]"
              >
                11111
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
