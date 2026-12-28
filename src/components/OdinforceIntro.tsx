import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { WorthinessCracksSvg } from "@/components/worthiness/WorthinessCracksSvg";
import {
  WorthinessFxCanvas,
  type WorthinessFxController,
} from "@/components/worthiness/WorthinessFxCanvas";
import { WorthinessRuneCircle } from "@/components/worthiness/WorthinessRuneCircle";

export interface OdinforceIntroProps {
  onExitStart?: () => void;
  onComplete: () => void;
}

type WorthinessState =
  | "INITIALISING"
  | "LOADING"
  | "LAUNCHING"
  | "BLACKOUT"
  | "HOMEPAGE_ACTIVE";

const MIN_LOAD_DISPLAY_MS = 1400;
const MAX_PRELOAD_WAIT_MS = 15000;

/**
 * Full website assets preloaded during the 0% -> 100% intro sequence.
 */
const ALL_PRELOAD_ASSETS: { src: string; weight: number }[] = [
  { src: "/assets/worthiness/storm-plate.jpg", weight: 16 },
  { src: "/assets/home/awakening/mjolnir.png", weight: 14 },
  { src: "/brand/background.jpg", weight: 10 },
  { src: "/brand/mountain.png", weight: 10 },
  { src: "/brand/stone.png", weight: 9 },
  { src: "/brand/tr.png", weight: 4 },
  { src: "/brand/ces.png", weight: 4 },
  { src: "/brand/traces-triangle.png", weight: 3 },
  { src: "/brand/traces-logo.png", weight: 3 },
  { src: "/brand/sbg.jpg", weight: 5 },
  { src: "/brand/temple-door.jpg", weight: 3 },
  { src: "/brand/temple-door-frame.png", weight: 2 },
  { src: "/brand/temple-door-left.png", weight: 2 },
  { src: "/brand/temple-door-right.png", weight: 2 },
  { src: "/brand/tce-mythic-building.jpg", weight: 3 },
  { src: "/brand/tce-mythic-building-fg.png", weight: 2 },
  { src: "/brand/tce-top-banner.png", weight: 2 },
  { src: "/brand/shrishti-logo.png", weight: 2 },
  { src: "/brand/runestone-card.png", weight: 2 },
  { src: "/brand/mission-scroll.png", weight: 1 },
  { src: "/brand/dossier-scroll.png", weight: 1 },
  // Meet Our Team & Gaja assets
  { src: "/brand/team-bg.jpg", weight: 6 },
  { src: "/assets/team-convergence-v3/environment/dawn.png", weight: 6 },
  { src: "/assets/team-convergence-v3/environment/dawn-portrait.png", weight: 4 },
  { src: "/assets/team-convergence-v3/characters/walk.png", weight: 3 },
  { src: "/assets/team-convergence-v3/characters/ajay/idle.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/characters/ajay/launch.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/characters/ajay/reach.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/characters/gokul/idle.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/characters/gokul/launch.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/characters/gokul/reach.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/hands/catch.png", weight: 3 },
  { src: "/assets/team-convergence-v3/hands/lock.png", weight: 3 },
  { src: "/assets/team-convergence-v3/portraits/ajay-portrait.webp", weight: 2 },
  { src: "/assets/team-convergence-v3/portraits/gokul-portrait.webp", weight: 2 },
  { src: "/assets/creators/ajay-card.jpg", weight: 2 },
  { src: "/assets/team-convergence/scene-brotherhood.jpg", weight: 2 },
  { src: "/assets/team-convergence/valkyrie-deviga.jpg", weight: 2 },
  { src: "/assets/team-convergence/valkyries-center.jpg", weight: 2 },
  { src: "/assets/team-convergence/valkyrie-dhanushya.jpg", weight: 2 },
  { src: "/assets/gaja/guardian-celestial.png", weight: 3 },
];

/**
 * TRACES'27 — THE WORTHINESS TEST
 * Interactive cinematic loading screen & hold-to-summon entry gate.
 * Launches the exact same Mjölnir render off the top-right corner into a pure
 * #000000 blackout so the existing scroll-driven homepage waits cleanly at progress 0.
 */
export function OdinforceIntro({ onExitStart, onComplete }: OdinforceIntroProps) {
  const [machineState, setMachineState] = useState<WorthinessState>("INITIALISING");
  const [loadProgress, setLoadProgress] = useState(0);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [readyPulse, setReadyPulse] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  const sceneRef = useRef<HTMLDivElement | null>(null);
  const hammerRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const uiRef = useRef<HTMLDivElement | null>(null);
  const blackoutRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<WorthinessFxController | null>(null);

  const stateRef = useRef<WorthinessState>("INITIALISING");
  stateRef.current = machineState;
  const chargeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const launchStartedRef = useRef(false);

  const onExitStartRef = useRef(onExitStart);
  onExitStartRef.current = onExitStart;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stopChargeLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applyHammerIdleTransform = useCallback((p: number, timeMs: number) => {
    const hammer = hammerRef.current;
    const shadow = shadowRef.current;
    const scene = sceneRef.current;
    if (!hammer) return;

    const reduced =
      document.documentElement.dataset.quality === "REDUCED_MOTION" ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    if (reduced) {
      hammer.style.transform = `translate(-50%, -52%)`;
      if (shadow) shadow.style.opacity = "0.9";
      if (scene) scene.style.transform = "scale(1)";
      return;
    }

    // Vibration increases with hold progress (0->1) while staying physically grounded until 70%+
    const vibAmp = p < 0.15 ? p * 2.5 : p * 2.4;
    const vx = Math.sin(timeMs * 0.048) * vibAmp;
    const vy = Math.cos(timeMs * 0.062) * vibAmp * 0.65;
    const rot = p > 0.2 ? Math.sin(timeMs * 0.036) * p * 0.45 : 0;
    const liftPx = p > 0.68 ? ((p - 0.68) / 0.32) * 14 : 0;

    hammer.style.transform = `translate(calc(-50% + ${vx.toFixed(2)}px), calc(-52% + ${(vy - liftPx).toFixed(2)}px)) rotate(${rot.toFixed(2)}deg)`;
    if (shadow) {
      const sScale = 1 + liftPx * 0.012;
      shadow.style.transform = `translate(-50%, -50%) scale(${sScale.toFixed(3)})`;
      shadow.style.opacity = String(Math.max(0.45, 0.94 - liftPx * 0.028).toFixed(3));
    }
    if (scene) {
      const camScale = 1 + Math.min(1, Math.max(0, (p - 0.35) / 0.65)) * 0.025;
      scene.style.transform = `scale(${camScale.toFixed(4)})`;
    }
  }, []);

  const triggerLaunch = useCallback(() => {
    if (launchStartedRef.current || doneRef.current) return;
    launchStartedRef.current = true;
    stopChargeLoop();
    setMachineState("LAUNCHING");
    setChargeProgress(1);
    chargeRef.current = 1;

    const hammer = hammerRef.current;
    const shadow = shadowRef.current;
    const ui = uiRef.current;
    const blackout = blackoutRef.current;
    const reduced =
      document.documentElement.dataset.quality === "REDUCED_MOTION" ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    const finishToHomepage = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setMachineState("HOMEPAGE_ACTIVE");
      fxRef.current?.stop();
      // Ensure homepage starts strictly at scroll 0 before removing the black veil
      window.scrollTo(0, 0);
      document.documentElement.removeAttribute("data-intro-active");
      onExitStartRef.current?.();
      onCompleteRef.current();
    };

    if (reduced || !hammer || !blackout) {
      if (blackout) {
        gsap.to(blackout, {
          opacity: 1,
          duration: 0.35,
          ease: "power2.inOut",
          onComplete: finishToHomepage,
        });
      } else {
        finishToHomepage();
      }
      return;
    }

    // Step 1: Fire final lightning strike onto hammer head
    const hRect = hammer.getBoundingClientRect();
    const hx = hRect.left + hRect.width * 0.46;
    const hy = hRect.top + hRect.height * 0.62;
    fxRef.current?.triggerStrike(hx, hy);
    fxRef.current?.setState({ charge: 1, phase: "strike", hammerX: hx, hammerY: hy });

    // Compute upper-right off-screen exit vector so entire hammer + handle exits cleanly
    const exitX = window.innerWidth * 0.72 + hRect.width * 0.85;
    const exitY = -(window.innerHeight * 0.74 + hRect.height * 0.85);

    const tl = gsap.timeline({ onComplete: finishToHomepage });

    // Fade UI cleanly while hammer lifts
    if (ui) {
      tl.to(ui, { opacity: 0, y: 12, duration: 0.25, ease: "power2.in" }, 0.14);
    }

    // Step 2: Slight tension lift from stone
    tl.to(
      hammer,
      { y: "-=18", rotation: -4, duration: 0.18, ease: "power2.out" },
      0.14
    );

    if (shadow) {
      tl.to(shadow, { opacity: 0, scale: 1.35, duration: 0.26, ease: "power2.out" }, 0.18);
    }

    // Step 3: Rapid curved launch off the TOP-RIGHT corner (matches homepage hammer arrival!)
    tl.call(() => {
      fxRef.current?.setState({ charge: 1, phase: "launch", hammerX: hx, hammerY: hy });
    }, undefined, 0.3);

    tl.to(
      hammer,
      {
        x: exitX,
        y: exitY,
        scale: 0.62,
        rotation: 26,
        duration: 0.56,
        ease: "power3.in",
        onUpdate: () => {
          const r = hammer.getBoundingClientRect();
          fxRef.current?.setState({
            charge: 1,
            phase: "launch",
            hammerX: r.left + r.width * 0.46,
            hammerY: r.top + r.height * 0.62,
          });
        },
      },
      0.3
    );

    // Step 4: Pure #000000 blackout so existing homepage mounts invisibly at progress 0
    tl.to(
      blackout,
      {
        opacity: 1,
        duration: 0.34,
        ease: "power2.in",
        onStart: () => setMachineState("BLACKOUT"),
      },
      0.66
    );
  }, [stopChargeLoop]);

  // Preload all website assets while smoothly advancing 0 -> 100%, then auto-launch Mjölnir top-right
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.setAttribute("data-intro-active", "true");
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    setMachineState("LOADING");

    let cancelled = false;
    let earnedWeight = 0;
    const totalWeight = ALL_PRELOAD_ASSETS.reduce((sum, a) => sum + a.weight, 0);
    let realTargetPct = 0;
    let assetsSettled = false;
    let doneCount = 0;
    const startTime = performance.now();

    const onItemSettled = (weight: number) => {
      if (cancelled) return;
      doneCount += 1;
      earnedWeight += weight;
      realTargetPct = Math.min(100, Math.round((earnedWeight / totalWeight) * 100));
      if (doneCount >= ALL_PRELOAD_ASSETS.length) {
        assetsSettled = true;
        realTargetPct = 100;
      }
    };

    const imgs: HTMLImageElement[] = ALL_PRELOAD_ASSETS.map(({ src, weight }) => {
      const img = new Image();
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => undefined).finally(() => onItemSettled(weight));
        } else {
          onItemSettled(weight);
        }
      };
      img.onerror = () => onItemSettled(weight);
      img.src = src;
      return img;
    });

    const fallbackTimer = window.setTimeout(() => {
      assetsSettled = true;
      realTargetPct = 100;
    }, MAX_PRELOAD_WAIT_MS);

    let animRaf = 0;
    let currentDisplay = 0;

    const tickProgress = (now: number) => {
      if (cancelled || launchStartedRef.current || doneRef.current) return;
      const timePct = Math.min(100, ((now - startTime) / MIN_LOAD_DISPLAY_MS) * 100);
      const allowedTarget = assetsSettled ? Math.min(100, timePct) : Math.min(realTargetPct, timePct, 96);

      currentDisplay = Math.min(100, currentDisplay + Math.max(0.8, (allowedTarget - currentDisplay) * 0.2));
      const rounded = Math.min(100, Math.round(currentDisplay));
      setLoadProgress(rounded);

      const chargeRatio = Math.max(0, (rounded - 35) / 65);
      chargeRef.current = chargeRatio;
      setChargeProgress(chargeRatio);
      applyHammerIdleTransform(chargeRatio, now);

      const rect = hammerRef.current?.getBoundingClientRect();
      fxRef.current?.setState({
        charge: chargeRatio,
        phase: rounded > 40 ? "charging" : "ready",
        hammerX: rect ? rect.left + rect.width * 0.46 : window.innerWidth * 0.5,
        hammerY: rect ? rect.top + rect.height * 0.62 : window.innerHeight * 0.48,
      });

      if (assetsSettled && timePct >= 100 && rounded >= 100) {
        setLoadProgress(100);
        setReadyPulse(true);
        triggerLaunch();
        return;
      }

      animRaf = window.requestAnimationFrame(tickProgress);
    };

    animRaf = window.requestAnimationFrame(tickProgress);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animRaf);
      stopChargeLoop();
      window.clearTimeout(fallbackTimer);
      imgs.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.removeAttribute("data-intro-active");
    };
  }, [applyHammerIdleTransform, stopChargeLoop, triggerLaunch]);

  const isLocked = machineState === "LAUNCHING" || machineState === "BLACKOUT";

  return (
    <div
      role="region"
      aria-label="TRACES’27 — The Worthiness Test"
      className="worthiness-root"
    >
      {/* Storm Environment Scene (subtle push-in during charge) */}
      <div ref={sceneRef} className="worthiness-scene">
        {!bgFailed ? (
          <img
            src="/assets/worthiness/storm-plate.jpg"
            alt=""
            aria-hidden="true"
            draggable={false}
            onError={() => setBgFailed(true)}
            className="worthiness-bg-img"
          />
        ) : (
          <div className="worthiness-bg-fallback" aria-hidden="true" />
        )}

        <div className="worthiness-vignette" aria-hidden="true" />

        {/* Living Golden Rune Circle — real asset-loading progress indicator */}
        <WorthinessRuneCircle
          loadProgress={loadProgress}
          chargeProgress={chargeProgress}
          readyPulse={readyPulse}
        />

        {/* Branching Electric-Blue Stone Cracks radiating under Mjölnir */}
        <WorthinessCracksSvg
          chargeProgress={chargeProgress}
          loadProgress={loadProgress}
          launching={isLocked}
        />

        {/* Contact Shadow beneath the resting hammer */}
        <div ref={shadowRef} className="worthiness-hammer-shadow" aria-hidden="true" />

        {/* Independent Photorealistic Mjölnir (reuses exact homepage render!) */}
        <div ref={hammerRef} className="worthiness-hammer-anchor" aria-hidden="true">
          <img
            src="/assets/home/awakening/mjolnir.png"
            alt=""
            draggable={false}
            className="worthiness-hammer-img"
          />
        </div>
      </div>

      {/* Procedural Lightning, Charge Arcs, Strike & Particles Canvas */}
      <WorthinessFxCanvas controllerRef={fxRef} />

      {/* Top Branding: TRACES'27 */}
      <div className="worthiness-brand" aria-hidden="true">
        <span className="worthiness-brand__rule" />
        <span className="worthiness-brand__text">TRACES&rsquo;27</span>
        <span className="worthiness-brand__rule worthiness-brand__rule--right" />
      </div>

      {/* Bottom Loading Progress (0% -> 100%, auto-launches Mjölnir on completion) */}
      <div ref={uiRef} className="worthiness-ui">
        <div
          role="progressbar"
          aria-label="Loading TRACES'27"
          aria-valuenow={loadProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="flex w-64 flex-col items-center gap-2 sm:w-72"
        >
          <p className="font-mono-hud text-[11px] font-semibold tracking-[0.3em] text-[#E7BC68] uppercase">
            Awakening the Storm
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#D4B074]/35 bg-black/60">
            <div
              style={{
                width: `${loadProgress}%`,
                background: "linear-gradient(90deg, #0b4f40 0%, #6EE7B7 50%, #FFD166 100%)",
              }}
              className="h-full transition-[width] duration-75"
            />
          </div>
          <p className="font-mono-hud text-sm font-bold tracking-[0.24em] text-[#FFF1C7]">
            {loadProgress}%
          </p>
        </div>
      </div>

      {/* Pure #000000 blackout veil for seamless handoff to the homepage's black scroll start */}
      <div ref={blackoutRef} className="worthiness-blackout" aria-hidden="true" />
    </div>
  );
}
