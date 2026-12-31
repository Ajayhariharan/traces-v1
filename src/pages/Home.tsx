import { type CSSProperties, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowRight, Calendar, ChevronDown, ExternalLink, Eye, LogIn, MapPin, Users } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import { WelcomeFooter } from "@/components/WelcomeFooter";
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
import { callBackendApi, isProtectedBackendRequired } from "@/lib/backendApi";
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

// Temporary homepage preview. Set to null to resume live registration counts.
const REGISTRATION_COUNT_OVERRIDE: number | null = 15;

export function Home({
  introActive,
  staticEffects,
  participant,
  onOpenLogin,
  onNavigatePage,
}: {
  introActive: boolean;
  staticEffects: boolean;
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
  const openingRef = useRef<gsap.core.Tween | null>(null);

  const pinStageRef = useRef<HTMLElement | null>(null);
  const skyParallaxRef = useRef<HTMLDivElement | null>(null);
  const mountainParallaxRef = useRef<HTMLDivElement | null>(null);
  const stoneParallaxRef = useRef<HTMLDivElement | null>(null);
  const fadeBottomRef = useRef<HTMLDivElement | null>(null);
  const sec1CueRef = useRef<HTMLButtonElement | null>(null);
  const sec1DateRef = useRef<HTMLDivElement | null>(null);

  const awakeningShockwaveRef = useRef<HTMLDivElement | null>(null);
  const awakeningShadowRef = useRef<HTMLDivElement | null>(null);
  const awakeningMjolnirRef = useRef<HTMLDivElement | null>(null);
  const awakeningTitleRef = useRef<HTMLDivElement | null>(null);
  const awakeningFxRef = useRef<FxController | null>(null);
  const awakeningImpactFiredRef = useRef(false);

  const sec2LayerRef = useRef<HTMLDivElement | null>(null);
  const festivalContentRef = useRef<HTMLDivElement | null>(null);
  const sec2BgRef = useRef<HTMLDivElement | null>(null);
  const sec2CardRef = useRef<HTMLDivElement | null>(null);
  const sec2ActionsRef = useRef<HTMLDivElement | null>(null);
  const sec2CountdownRef = useRef<HTMLDivElement | null>(null);
  const sec2FooterRef = useRef<HTMLDivElement | null>(null);
  const buildingBgRef = useRef<HTMLDivElement | null>(null);
  const asgardCamRef = useRef<HTMLDivElement | null>(null);
  const asgardDimRef = useRef<HTMLDivElement | null>(null);
  const tceBottomFocusRef = useRef<HTMLDivElement | null>(null);
  const tceDomeEmphasisRef = useRef<HTMLDivElement | null>(null);
  const asgardSkyBlendRef = useRef<HTMLDivElement | null>(null);
  // THE FORGING OF TCE refs (replaces obsolete temple doors, shares buildingBgRef & asgardCamRef)
  const forgingRevealRef = useRef<HTMLDivElement | null>(null);
  const forgingGroundExtRef = useRef<HTMLDivElement | null>(null);
  const forgingGroundDimRef = useRef<HTMLDivElement | null>(null);
  const forgingSkyExtRef = useRef<HTMLDivElement | null>(null);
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
    assembledWrap: null,
    shineOverlay: null,
  });
  const asgardParticlesRef = useRef<AsgardParticlesController | null>(null);

  const enterTempleRef = useRef<(() => void) | null>(null);
  const INTRO_OFFSET = 18;
  const [registeredCount, setRegisteredCount] = useState<number | null>(REGISTRATION_COUNT_OVERRIDE);
  const [visitorCount, setVisitorCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const VISIT_FLAG = "traces_visitor_counted_v1";

    const commitCount = (count: number, countedNow: boolean) => {
      try {
        if (countedNow) window.sessionStorage.setItem(VISIT_FLAG, "1");
      } catch {
        // Ignore storage errors
      }
      if (active) setVisitorCount(count);
    };

    const trackVisitor = async () => {
      let alreadyCounted = false;
      try {
        alreadyCounted = window.sessionStorage.getItem(VISIT_FLAG) === "1";
      } catch {
        alreadyCounted = false;
      }

      // 1. Primary: Atomic Supabase RPC (works even with ad blockers & no 3rd-party API)
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const rpcName = alreadyCounted ? "get_visitor_count" : "increment_visitor_count";
          const { data, error } = await supabase.rpc(rpcName);
          const count = typeof data === "number" ? data : Number(data);
          if (!error && Number.isFinite(count) && count >= 0) {
            commitCount(count, !alreadyCounted);
            return;
          }
        } catch {
          // Fall through to Edge Function fallback
        }
      }

      // 2. Fallback: traces-api Edge Function
      try {
        const res = await callBackendApi<{ count?: number }>("public_visitor_count", {
          increment: !alreadyCounted,
        });
        const count = Number(res.data?.count);
        if (res.ok && Number.isFinite(count) && count >= 0) {
          commitCount(count, !alreadyCounted);
          return;
        }
      } catch {
        // Leave the count unavailable if both Supabase requests fail.
      }
    };
    void trackVisitor();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (REGISTRATION_COUNT_OVERRIDE !== null) return;
    let active = true;
    const loadCount = async () => {
      let sbCount: number | null = null;
      if (isProtectedBackendRequired()) {
        const apiCount = await callBackendApi<{ count?: number }>("public_participant_count");
        if (apiCount.ok && typeof apiCount.data?.count === "number") {
          sbCount = apiCount.data.count;
        }
      } else {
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
      }
      if (active) {
        setRegisteredCount(sbCount);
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
    lenis.stop();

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
      if (sec1DateRef.current) {
        gsap.set(sec1DateRef.current, { opacity: 0, x: 24 });
      }
      if (sec1CueRef.current) sec1CueRef.current.disabled = true;

      gsap.set(sec2BgRef.current, { opacity: 0, scale: 1.1 });
      gsap.set(sec2CardRef.current, { opacity: 0, y: 80, scale: 0.9 });
      gsap.set(sec2ActionsRef.current, { opacity: 0, y: 115, scale: 0.92 });
      gsap.set(sec2CountdownRef.current, { opacity: 0, y: 145, scale: 0.9 });
      gsap.set(sec2FooterRef.current, { opacity: 0, y: 145 });
      // Init THE FORGING OF TCE (blueprint concealed, real building clipped hidden until Phase 06)
      // Full building reveal starts at natural brightness (all darkening overlays strictly at opacity 0)
      gsap.set(buildingBgRef.current, { opacity: 0, scale: 1 });
      gsap.set(asgardCamRef.current, { scale: 1, yPercent: 0, transformOrigin: "50% 30%" });
      gsap.set(asgardDimRef.current, { opacity: 0 });
      gsap.set(tceBottomFocusRef.current, { opacity: 0 });
      gsap.set(forgingGroundDimRef.current, { opacity: 0 });
      gsap.set(tceDomeEmphasisRef.current, { opacity: 0 });
      gsap.set(asgardSkyBlendRef.current, { opacity: 0 });
      gsap.set([forgingRevealRef.current, forgingGroundExtRef.current, forgingSkyExtRef.current], {
        clipPath: "inset(0 0 0 100%)",
      });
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

      // Init unified Asgard Title tucked behind the TCE building dome
      gsap.set(asgardTitleRef.current.assembledWrap, {
        opacity: 0,
        yPercent: 195,
        scale: 0.92,
      });
      gsap.set(asgardTitleRef.current.shineOverlay, {
        backgroundPosition: "160% 0%",
        opacity: 0,
      });

      // One clock for the automatic opening and the subsequent scroll animation.
      const tl = gsap.timeline({ paused: true });
      tl.eventCallback("onUpdate", () => {
        const t = tl.time();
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

        // Keep lightning in sync with the automatic hammer drop.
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
      });

      tl.to(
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
          sec1DateRef.current,
          { opacity: 1, x: 0, duration: 0.9, ease: "power2.out" },
          7.2
        )
        .to(
          fadeBottomRef.current,
          { opacity: 1, duration: 2.4, ease: "none" },
          6.2
        )
        .to(
          awakeningTitleRef.current,
          { yPercent: 0, opacity: 1, duration: 8.16, ease: "power2.out" },
          8.4
        )
        .to(
          sec1CueRef.current,
          { opacity: 1, duration: 1.2, ease: "none" },
          16.8
        );

      // Phase 1: Every layer in Section 1 moves in 3D parallax & disperses (shifted by +INTRO_OFFSET)
      tl.to(
        sec1CueRef.current,
        { y: -22, opacity: 0, duration: 1.4, ease: "power1.out" },
        INTRO_OFFSET + 0
      )
        .to(
          sec1DateRef.current,
          { x: 24, opacity: 0, duration: 1.8, ease: "power1.out" },
          INTRO_OFFSET + 0.8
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
          [forgingRevealRef.current, forgingGroundExtRef.current, forgingSkyExtRef.current],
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
        .set([tceBottomFocusRef.current, forgingGroundDimRef.current], { opacity: 0 }, 0)
        .set(tceDomeEmphasisRef.current, { opacity: 0 }, 0)
        .set(asgardDimRef.current, { opacity: 0 }, 0)
        .to({}, { duration: 0.20 }, 0)

        // 0.20 -> 0.42: Cinematic Dome Focus begins — lower building gradually darkens, subtle camera push towards dome
        .to(
          [tceBottomFocusRef.current, forgingGroundDimRef.current],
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
          [tceBottomFocusRef.current, forgingGroundDimRef.current],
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
        .to(
          asgardSkyBlendRef.current,
          { opacity: 1, duration: 0.35, ease: "sine.inOut" },
          "titleRiseStart"
        )

        // Unified "IT'S TCE FEST" rises smoothly from behind the building silhouette as user scrolls down
        .to(
          asgardTitleRef.current.assembledWrap,
          { opacity: 1, duration: 0.05 },
          "titleRiseStart"
        )
        .to(
          asgardTitleRef.current.assembledWrap,
          { yPercent: 0, scale: 1, duration: 0.38, ease: "power2.out" },
          "titleRiseStart"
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

        // Metallic shine sweep once "IT'S TCE FEST" has risen above the dome
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0.95, duration: 0.015 },
          0.82
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { backgroundPosition: "-60% 0%", duration: 0.07, ease: "power1.inOut" },
          0.82
        )
        .to(
          asgardTitleRef.current.shineOverlay,
          { opacity: 0, duration: 0.02 },
          0.89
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
          sec2FooterRef.current,
          { y: 0, opacity: 1, duration: 4.1, ease: "power2.out" },
          "<"
        );

      // Scroll zero is the settled title. Keep the original distance per timeline unit.
      const scrollDuration = tl.duration() - INTRO_OFFSET;
      const trigger = ScrollTrigger.create({
        id: "traces-home-cinematic",
        trigger: stage,
        start: "top top",
        end: () => {
          const screens = window.innerWidth < 768 ? 7.2 : 8.6;
          return "+=" + Math.round(window.innerHeight * screens * scrollDuration / tl.duration());
        },
        pin: true,
        pinSpacing: true,
        refreshPriority: 10,
        anticipatePin: 1,
        onUpdate: (self) => {
          if (!lenis.isStopped) tl.time(INTRO_OFFSET + self.progress * scrollDuration);
        },
      });
      enterTempleRef.current = () => {
        const target = trigger.start + (trigger.end - trigger.start) * (6.8 / scrollDuration);
        lenis.scrollTo(target, { duration: 1.35 });
      };
      openingRef.current = tl.tweenTo(INTRO_OFFSET, {
        paused: true,
        duration: 3,
        ease: "none",
        onComplete: () => {
          if (sec1CueRef.current) sec1CueRef.current.disabled = false;
          lenis.start();
        },
      });
    }, pinStageRef);

    // Fit the pinned content between the header and footer, even when counts wrap.
    const content = festivalContentRef.current;
    const slot = content?.parentElement;
    const fitFestival = new ResizeObserver(() => {
      if (!content || !slot || !content.offsetHeight) return;
      const scale = Math.min(1, slot.clientHeight / content.offsetHeight);
      content.style.transform = scale < 1 ? `scale(${scale})` : "";
    });
    if (content && slot) {
      fitFestival.observe(content);
      fitFestival.observe(slot);
    }
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      fitFestival.disconnect();
      openingRef.current = null;
      enterTempleRef.current = null;
      awakeningImpactFiredRef.current = false;
      awakeningFxRef.current?.clear();
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!introActive && !reducedMotion) openingRef.current?.play();
  }, [introActive, reducedMotion]);

  const useBifrost = visualConfig.livingBifrost;

  const secondSectionInner = (
    <div ref={festivalContentRef} className="mx-auto flex w-full max-w-6xl shrink-0 flex-col items-center text-center">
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

          <div className="relative z-10 flex flex-col items-center px-5 py-8 sm:px-8 sm:py-8 md:px-10 md:py-9">
            {/* TCE Banner + Circular Shrishti Emblem above TRACES'27 heading */}
            <div className="mb-5 flex flex-wrap items-center justify-center gap-3.5 sm:mb-5 sm:gap-4">
              <div className="bifrost-logo-plate px-3.5 py-2 sm:px-4 sm:py-2">
                <img
                  src="/brand/tce-top-banner.png"
                  alt="Thiagarajar College of Engineering, Madurai — NAAC A++, NIRF, IIC"
                  className="h-10 w-auto object-contain sm:h-10 md:h-12"
                />
              </div>
              <img
                src="/brand/shrishti-logo.png"
                alt="Shrishti Cultural Association"
                className="h-14 w-14 shrink-0 rounded-full object-contain shadow-[0_8px_24px_rgba(0,0,0,0.65)] ring-2 ring-[#FFD580]/60 sm:h-14 sm:w-14 md:h-16 md:w-16"
              />
            </div>

            <h1 className="bifrost-title font-display text-xl font-extrabold tracking-wide sm:text-xl md:text-[1.35rem] md:whitespace-nowrap lg:text-[1.75rem] xl:text-[2.1rem]">
              {BRAND.name} — {siteConfig.descriptor}
            </h1>
            <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-[#A1B4C5] sm:mt-2.5 sm:text-xs md:text-[13px] lg:text-[14px] xl:text-[15px]">
              <span className="font-semibold text-[#FFD580]">Organised by Shrishti Cultural Association</span> · {siteConfig.subtitle} · {siteConfig.tagline}.
            </p>

            {/* Key Details */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[12px] font-medium sm:mt-5 sm:gap-2.5 sm:text-xs">
              <span className="bifrost-chip px-4 py-2 sm:px-4 sm:py-2">
                <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" />
                {siteConfig.dates.display}
              </span>
              <span className="bifrost-chip px-4 py-2 sm:px-4 sm:py-2">
                <MapPin className="h-3.5 w-3.5 text-[#39FFD1]" />
                {siteConfig.venueFull}
              </span>
              <span className="bifrost-chip bifrost-chip--gold px-4 py-2 font-semibold sm:px-4 sm:py-2">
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
              <span className="font-semibold text-[#D4B074]">Organised by Shrishti Cultural Association</span> · {siteConfig.subtitle} · {siteConfig.tagline}.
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
        className="mt-5 flex w-full flex-nowrap items-center justify-center gap-1.5 will-change-transform sm:mt-7 sm:w-auto sm:flex-wrap sm:gap-3"
      >
        <a
          href={siteConfig.urls.registration}
          target="_blank"
          rel="noopener noreferrer"
          className={
            useBifrost
              ? "bifrost-btn-primary inline-flex h-9 flex-1 items-center justify-center gap-1 whitespace-nowrap px-2 text-[10px] font-semibold sm:h-11 sm:flex-initial sm:gap-2 sm:px-6 sm:text-sm"
              : "temple-btn-primary inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg whitespace-nowrap px-2 text-[10px] font-semibold text-white sm:h-11 sm:flex-initial sm:gap-2 sm:px-6 sm:text-sm"
          }
        >
          <span>Register Now</span>
          <ExternalLink className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
        </a>

        <button
          type="button"
          onClick={onOpenLogin}
          className={
            useBifrost
              ? "bifrost-btn-secondary inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap px-2 text-[10px] font-semibold sm:h-11 sm:flex-initial sm:gap-2 sm:px-5 sm:text-sm"
              : "inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#A1D0B5]/28 bg-[#0E191B]/88 whitespace-nowrap px-2 text-[10px] font-semibold text-white transition-colors hover:border-[#6EE7B7] sm:h-11 sm:flex-initial sm:gap-2 sm:px-5 sm:backdrop-blur-sm sm:text-sm"
          }
        >
          <LogIn className={`h-3 w-3 shrink-0 sm:h-4 sm:w-4 ${useBifrost ? "text-[#39FFD1]" : "text-[#6EE7B7]"}`} />
          <span>{participant ? `Profile (${participant.participantId})` : "Participant Login"}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigatePage("events")}
          className={
            useBifrost
              ? "bifrost-btn-secondary inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap px-2 text-[10px] font-semibold text-[#EAFBFF] sm:h-11 sm:flex-initial sm:gap-2 sm:px-5 sm:text-sm"
              : "inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#6EE7B7]/45 bg-[#101E20]/82 whitespace-nowrap px-2 text-[10px] font-semibold text-[#BFF0D5] transition-colors hover:bg-[#6EE7B7]/12 sm:h-11 sm:flex-initial sm:gap-2 sm:px-5 sm:backdrop-blur-sm sm:text-sm"
          }
        >
          <span>Explore Events</span>
          <ArrowRight className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
        </button>
      </div>

      <div
        ref={sec2CountdownRef}
        className={`mt-5 flex flex-col items-center gap-3 will-change-transform sm:mt-6 sm:gap-4 ${reducedMotion ? "" : "opacity-0"}`}
      >
        {/* Visitors & Registrations Stats */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <div
            className={
              useBifrost
                ? "inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full border border-[#39FFD1]/30 bg-[#071217]/75 px-2 py-1.5 sm:px-4 text-xs shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:text-sm"
                : "inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full border border-[#6EE7B7]/35 bg-[#101E20]/82 px-2 py-1.5 sm:px-4 text-xs sm:text-sm"
            }
          >
            <Eye className="h-3.5 w-3.5 text-[#39FFD1]" aria-hidden="true" />
            <span className="font-mono-hud text-[10px] tracking-[0.16em] text-[#A1B4C5] uppercase">
              Visitors
            </span>
            <span className="font-mono-hud font-bold text-[#EAFBFF] tabular-nums">
              {visitorCount !== null ? visitorCount.toLocaleString("en-IN") : "—"}
            </span>
          </div>

          <div
            className={
              useBifrost
                ? "inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full border border-[#D4B074]/35 bg-[#071217]/75 px-2 py-1.5 sm:px-4 text-xs shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:text-sm"
                : "inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full border border-[#D4B074]/40 bg-[#101E20]/82 px-2 py-1.5 sm:px-4 text-xs sm:text-sm"
            }
          >
            <Users className="h-3.5 w-3.5 text-[#D4B074]" aria-hidden="true" />
            <span className="font-mono-hud text-[10px] tracking-[0.16em] text-[#A1B4C5] uppercase">
              Registrations{REGISTRATION_COUNT_OVERRIDE !== null ? " (demo)" : ""}
            </span>
            <span className="font-mono-hud font-bold text-[#FDE68A] tabular-nums">
              {registeredCount !== null ? registeredCount.toLocaleString("en-IN") : "—"}
            </span>
          </div>
        </div>

        {/* Monumental Live Countdown */}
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
            {!staticEffects && <SkyAtmosphere />}
          </div>

          {/* Logo Layer: Original TRACES Logo rises from behind transparent mountain ridge */}
          <div
            ref={awakeningTitleRef}
            style={{
              width: "min(64%, 92vw)",
              filter: "brightness(0.86) saturate(0.92) contrast(1.02)",
            }}
            className="absolute bottom-[51%] left-1/2 z-10 -translate-x-1/2 will-change-transform sm:bottom-[45.8%]"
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
        {!reducedMotion ? <AwakeningFxCanvas lite={staticEffects} controllerRef={awakeningFxRef} /> : null}

        {/* Bottom edge gradient on initial scene */}
        <div
          ref={fadeBottomRef}
          aria-hidden="true"
          style={{ backgroundImage: "linear-gradient(to bottom, transparent, var(--bg-page))" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28"
        />

        {/* Subtle Scroll Cue on Section 1 */}
        {!reducedMotion ? (
          <button
            ref={sec1CueRef}
            type="button"
            onClick={() => enterTempleRef.current?.()}
            aria-label="Scroll to enter the temple gate"
            className="absolute bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.25rem))] left-1/2 z-30 inline-flex -translate-x-1/2 cursor-pointer flex-col items-center gap-0.5 text-[11px] font-medium tracking-[0.22em] text-[#CBD5E1]/80 uppercase transition-colors hover:text-[#67E8F9] sm:bottom-6"
          >
            <span>Scroll</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        {/* Festival Date Ribbon on Welcome Page (appears after TRACES logo rises) */}
        <div
          ref={sec1DateRef}
          aria-label="Festival dates: Jan 23 - 24"
          className="pointer-events-none absolute right-1 bottom-[24%] z-[35] flex origin-right scale-[0.72] items-center select-none sm:right-8 sm:bottom-[23%] sm:scale-100"
        >
          <div className="relative flex items-center pr-4">
            <div
              className="relative flex items-center py-2 pr-7 pl-12 sm:py-2.5 sm:pr-9 sm:pl-20"
              style={{
                background:
                  "linear-gradient(90deg, rgba(6, 12, 14, 0) 0%, rgba(7, 20, 24, 0.78) 28%, rgba(12, 34, 38, 0.9) 78%, rgba(18, 42, 40, 0.94) 100%)",
                clipPath:
                  "polygon(0 0, calc(100% - 14px) 0, calc(100% - 14px) calc(50% - 8px), 100% 50%, calc(100% - 14px) calc(50% + 8px), calc(100% - 14px) 100%, 0 100%)",
                boxShadow:
                  "inset 0 1px 0 rgba(212, 176, 116, 0.45), inset 0 -1px 0 rgba(212, 176, 116, 0.45)",
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-[14px] w-px bg-[#D4B074]/55"
              />
              <span
                className="font-display text-lg font-bold tracking-[0.08em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-2xl"
                style={{
                  backgroundImage:
                    "linear-gradient(180deg, #FFF7DC 0%, #E8C77B 55%, #B88E46 100%)",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                }}
              >
                Jan 23 - 24
              </span>
            </div>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 64"
              className="-ml-3.5 h-12 w-5 shrink-0 drop-shadow-[0_0_10px_rgba(212,176,116,0.45)] sm:h-14 sm:w-6"
              fill="none"
            >
              <path
                d="M2 2 L2 14 L8 20 L8 24 L18 32 L8 40 L8 44 L2 50 L2 62"
                stroke="#D4B074"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
              <path
                d="M11 23 L21 32 L11 41"
                stroke="#6EE7B7"
                strokeWidth="1.45"
                strokeLinecap="square"
              />
            </svg>
          </div>
        </div>

        {/* Festival Information & Countdown (relocated after IT'S TCE FEST, directly above Footer) */}
        {!reducedMotion ? (
          <div
            ref={sec2LayerRef}
            className="pointer-events-none absolute inset-0 z-[60] flex flex-col items-center justify-between px-4 pt-14 pb-0 sm:px-8 sm:pt-16"
          >
            <div
              ref={sec2BgRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 overflow-hidden will-change-transform"
            >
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
            <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center">
              {secondSectionInner}
            </div>
            <div
              ref={sec2FooterRef}
              className="-mx-4 w-[calc(100%+2rem)] shrink-0 sm:-mx-8 sm:w-[calc(100%+4rem)]"
            >
              <WelcomeFooter onNavigatePage={onNavigatePage} transparentTop />
            </div>
          </div>
        ) : null}

        {/* THE ASCENSION OF ASGARD — Mythic Night TCE Building, golden energy streams & sky-assembled "IT'S TCE FEST" */}
        {!reducedMotion ? (
          <div
            ref={buildingBgRef}
            aria-hidden="true"
            style={{
              background: "#02050a",
            }}
            className="asgard-sky-extension pointer-events-none absolute inset-0 z-[52] overflow-hidden will-change-transform"
          >
            {/* Sky & top-edge blend shown only once building camera pullback starts */}
            <div
              ref={asgardSkyBlendRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-[30] h-36"
              style={{
                background:
                  "linear-gradient(to bottom, #0b1426 0%, rgba(11, 20, 38, 0.85) 38%, rgba(16, 30, 56, 0.35) 72%, transparent 100%)",
              }}
            />

            {/* Camera wrapper anchored near the dome (50% 30%) so push-in keeps dome centered and full staircase visible at scale 1 */}
            <div
              ref={asgardCamRef}
              className="absolute inset-0 will-change-transform"
              style={{ transformOrigin: "50% 30%" }}
            >
              {/* 1672×941 aligned wrapper shifted slightly upward (-53.5% desktop, extended on mobile) */}
              <div className="tce-building-frame">
                {/* Clean midnight-blue blueprint environment shown before stone transformation */}
                <div className="forging-backdrop" aria-hidden="true" />

                {/* Soft top feather blending blueprint grid edge smoothly into the dark header sky on mobile */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[24%] md:hidden"
                  style={{
                    background:
                      "linear-gradient(to bottom, #02050a 0%, rgba(2, 5, 10, 0.72) 45%, rgba(2, 8, 17, 0.25) 78%, transparent 100%)",
                  }}
                />

                {/* Realistic TCE Admin Block clipped right->left during Phase 06 (same exact asset for Ascension of Asgard) */}
                <div
                  ref={forgingRevealRef}
                  className="pointer-events-none absolute inset-0 overflow-hidden will-change-[clip-path]"
                >
                  {/* Seamless top twilight sky blend inside the reveal wrapper so blueprint stays pure midnight blue */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[24%] md:hidden"
                    style={{
                      background:
                        "linear-gradient(to bottom, #0b1526 0%, #14243e 45%, #243b61 82%, transparent 100%)",
                    }}
                  />
                  <img
                    src="/brand/tce-admin/TCE-Admin.webp"
                    alt="Thiagarajar College of Engineering — Administrative Block"
                    draggable={false}
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 10%, black 24%, black 100%)",
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 10%, black 24%, black 100%)",
                    }}
                    className="absolute inset-0 h-full w-full select-none"
                  />

                  {/* Temporary darkening overlay kept strictly at opacity 0 during reveal */}
                  <div
                    ref={asgardDimRef}
                    className="pointer-events-none absolute inset-0 bg-[#050A14]"
                    style={{ opacity: 0 }}
                  />

                  {/* Unified "IT'S TCE FEST" title placed behind the building silhouette so it rises from behind the dome */}
                  <AsgardTitleOverlay refsObj={asgardTitleRef} />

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

                {/* Seamless twilight sky extension ABOVE TCE-Admin.webp on mobile — sweeps in exact lockstep with the golden frontier */}
                <div
                  ref={forgingSkyExtRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[84%] h-[60%] overflow-hidden will-change-[clip-path] md:hidden"
                  style={{
                    background:
                      "linear-gradient(to bottom, #02050a 0%, #02050a 70%, rgba(2, 5, 10, 0.72) 85%, rgba(2, 5, 10, 0.25) 94%, transparent 100%)",
                  }}
                />

                {/* Seamless ground & lawn extension below TCE-Admin.webp so no black gap appears after reveal */}
                <div
                  ref={forgingGroundExtRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-[98.6%] h-[52%] overflow-hidden will-change-[clip-path] md:top-[99.8%] md:h-[12%]"
                >
                  {/* Mobile: seamless repeating stone tiles texture (no upside-down stairs/bushes) */}
                  <div
                    className="h-full w-full md:hidden"
                    style={{
                      backgroundImage: 'url("/brand/tce-admin/tce-tiles.png")',
                      backgroundRepeat: "repeat",
                      backgroundSize: "100% auto",
                      backgroundPosition: "top center",
                    }}
                  />
                  {/* Desktop: original mirrored ground extension */}
                  <img
                    src="/brand/tce-admin/TCE-Admin.webp"
                    alt=""
                    draggable={false}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "833.33%",
                      transform: "scaleY(-1)",
                    }}
                    className="hidden select-none md:block"
                  />
                  {/* Synchronized darkening overlay so courtyard tiles darken smoothly with the building */}
                  <div
                    ref={forgingGroundDimRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 md:hidden"
                    style={{
                      background:
                        "linear-gradient(to bottom, rgba(2, 5, 12, 0.88) 0%, rgba(2, 5, 12, 0.94) 100%)",
                      opacity: 0,
                    }}
                  />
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
            {!staticEffects && <ForgingParticlesCanvas controllerRef={forgingParticlesRef} />}

            {/* Deterministic golden dust, terrace sparks & dome-tip convergence particles */}
            {!staticEffects && <AsgardParticlesCanvas controllerRef={asgardParticlesRef} />}

            {/* Preserved editorial caption: TWO DAYS. NINE CLUBS. ONE ARENA. */}
            <div
              ref={forgingCaptionRef}
              className="forging-caption hidden md:block md:top-1/2 md:left-[6%] md:max-w-[280px] md:-translate-y-1/2 md:bg-[radial-gradient(ellipse_at_center,rgba(4,9,18,0.58)_0%,rgba(4,9,18,0.22)_60%,transparent_100%)] md:px-4 md:py-3 md:text-left"
            >
              <p className="font-mono-hud text-[8.5px] font-semibold tracking-[0.22em] text-[#6EE7B7] uppercase sm:text-[10px] sm:tracking-[0.26em]">
                {BRAND.name} · Madurai
              </p>
              <h3 className="mt-1 font-display text-lg leading-snug font-bold text-[#F7F0DE] drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)] sm:mt-2 sm:text-3xl sm:leading-tight md:mt-3 lg:text-[2.1rem]">
                Two days.
                <br />
                Nine clubs.
                <br />
                One arena.
              </h3>
              <p className="mt-1.5 font-mono-hud text-[8.5px] tracking-[0.2em] text-[#FFD978] uppercase sm:mt-3 sm:text-[10px] sm:tracking-[0.22em] md:mt-4">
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
        </section>
      ) : null}

      {/* Reduced-motion fallback footer */}
      {reducedMotion ? (
        <WelcomeFooter onNavigatePage={onNavigatePage} transparentTop />
      ) : null}
    </main>
  );
}
