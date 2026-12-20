import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { WorthinessCracksSvg } from "@/components/worthiness/WorthinessCracksSvg";
import {
  WorthinessFxCanvas,
  type WorthinessFxController,
} from "@/components/worthiness/WorthinessFxCanvas";
import { WorthinessHoldButton } from "@/components/worthiness/WorthinessHoldButton";
import { WorthinessRuneCircle } from "@/components/worthiness/WorthinessRuneCircle";

export interface OdinforceIntroProps {
  onExitStart?: () => void;
  onComplete: () => void;
}

type WorthinessState =
  | "INITIALISING"
  | "LOADING"
  | "READY"
  | "CHARGING"
  | "RELEASING"
  | "LAUNCHING"
  | "BLACKOUT"
  | "HOMEPAGE_ACTIVE";

const HOLD_DURATION_MS = 1800;
const RELEASE_DECAY_MS = 360;
const MAX_PRELOAD_WAIT_MS = 9000;

/**
 * Critical Stage 1 assets (weighted real loading progress for the golden rune circle).
 * Non-critical routes & assets load lazily in the background after READY.
 */
const CRITICAL_ASSETS: { src: string; weight: number }[] = [
  { src: "/assets/worthiness/storm-plate.jpg", weight: 22 },
  { src: "/assets/home/awakening/mjolnir.jpg", weight: 18 },
  { src: "/brand/background.jpg", weight: 14 },
  { src: "/brand/mountain.png", weight: 14 },
  { src: "/brand/stone.png", weight: 12 },
  { src: "/brand/tr.png", weight: 6 },
  { src: "/brand/ces.png", weight: 6 },
  { src: "/brand/traces-triangle.png", weight: 4 },
  { src: "/brand/traces-logo.png", weight: 4 },
];

const BACKGROUND_PRELOAD_ASSETS = [
  "/brand/sbg.jpg",
  "/brand/temple-door.jpg",
  "/brand/temple-door-frame.png",
  "/brand/temple-door-left.png",
  "/brand/temple-door-right.png",
  "/brand/tce-mythic-building.jpg",
  "/brand/tce-mythic-building-fg.png",
  "/brand/tce-top-banner.png",
  "/brand/shrishti-logo.png",
  "/brand/runestone-card.png",
  "/brand/mission-scroll.png",
  "/brand/dossier-scroll.png",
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

  const startHold = useCallback(() => {
    if (stateRef.current !== "READY" && stateRef.current !== "RELEASING") return;
    stopChargeLoop();
    setMachineState("CHARGING");

    const startCharge = chargeRef.current;
    const startTime = performance.now() - startCharge * HOLD_DURATION_MS;

    const tick = (now: number) => {
      if (launchStartedRef.current || doneRef.current) return;
      const elapsed = now - startTime;
      const p = Math.min(1, Math.max(0, elapsed / HOLD_DURATION_MS));
      chargeRef.current = p;
      setChargeProgress(p);
      applyHammerIdleTransform(p, now);

      const rect = hammerRef.current?.getBoundingClientRect();
      fxRef.current?.setState({
        charge: p,
        phase: "charging",
        hammerX: rect ? rect.left + rect.width * 0.46 : window.innerWidth * 0.5,
        hammerY: rect ? rect.top + rect.height * 0.62 : window.innerHeight * 0.48,
      });

      if (p >= 1) {
        triggerLaunch();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyHammerIdleTransform, stopChargeLoop, triggerLaunch]);

  const cancelHold = useCallback(() => {
    if (launchStartedRef.current || doneRef.current) return;
    if (stateRef.current !== "CHARGING") return;
    stopChargeLoop();
    setMachineState("RELEASING");

    const from = chargeRef.current;
    const decayStart = performance.now();

    const decay = (now: number) => {
      if (launchStartedRef.current || doneRef.current) return;
      const t = Math.min(1, (now - decayStart) / RELEASE_DECAY_MS);
      const next = from * (1 - t * t);
      chargeRef.current = next;
      setChargeProgress(next);
      applyHammerIdleTransform(next, now);
      fxRef.current?.setState({ charge: next, phase: next > 0.02 ? "charging" : "ready" });

      if (t >= 1) {
        chargeRef.current = 0;
        setChargeProgress(0);
        setMachineState("READY");
        fxRef.current?.setState({ charge: 0, phase: "ready" });
        rafRef.current = null;
        return;
      }
      rafRef.current = window.requestAnimationFrame(decay);
    };

    rafRef.current = window.requestAnimationFrame(decay);
  }, [applyHammerIdleTransform, stopChargeLoop]);

  // Real weighted Stage 1 asset preloading + scroll lock during loading screen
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
    const totalWeight = CRITICAL_ASSETS.reduce((sum, a) => sum + a.weight, 0);

    const markReady = () => {
      if (cancelled || stateRef.current === "LAUNCHING" || stateRef.current === "BLACKOUT") return;
      setLoadProgress(100);
      setReadyPulse(true);
      setMachineState("READY");
      fxRef.current?.setState({ charge: 0, phase: "ready" });
      window.setTimeout(() => {
        if (!cancelled) setReadyPulse(false);
      }, 900);

      // Silently warm secondary assets in background without blocking entry
      BACKGROUND_PRELOAD_ASSETS.forEach((src) => {
        const bgImg = new Image();
        bgImg.src = src;
      });
    };

    let doneCount = 0;
    const onItemSettled = (weight: number) => {
      if (cancelled) return;
      doneCount += 1;
      earnedWeight += weight;
      const pct = Math.min(100, Math.round((earnedWeight / totalWeight) * 100));
      setLoadProgress(pct);
      if (doneCount >= CRITICAL_ASSETS.length) {
        markReady();
      }
    };

    const imgs: HTMLImageElement[] = CRITICAL_ASSETS.map(({ src, weight }) => {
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

    const fallbackTimer = window.setTimeout(markReady, MAX_PRELOAD_WAIT_MS);

    return () => {
      cancelled = true;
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
  }, [stopChargeLoop]);

  // Cancel incomplete hold cleanly on blur, tab hide, or mobile orientation change
  useEffect(() => {
    const onInterrupt = () => {
      if (stateRef.current === "CHARGING") cancelHold();
    };
    window.addEventListener("blur", onInterrupt);
    window.addEventListener("orientationchange", onInterrupt);
    document.addEventListener("visibilitychange", onInterrupt);
    return () => {
      window.removeEventListener("blur", onInterrupt);
      window.removeEventListener("orientationchange", onInterrupt);
      document.removeEventListener("visibilitychange", onInterrupt);
    };
  }, [cancelHold]);

  const isLoaded =
    machineState === "READY" ||
    machineState === "CHARGING" ||
    machineState === "RELEASING" ||
    machineState === "LAUNCHING" ||
    machineState === "BLACKOUT";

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
            src="/assets/home/awakening/mjolnir.jpg"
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

      {/* Bottom Interactive Typography & Hold Control */}
      <div ref={uiRef} className="worthiness-ui">
        {!isLoaded ? (
          <div
            role="progressbar"
            aria-label="Awakening the storm"
            aria-valuenow={loadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="flex flex-col items-center gap-1.5"
          >
            <p className="font-mono-hud text-[11px] font-semibold tracking-[0.3em] text-[#E7BC68] uppercase">
              Awakening the Storm
            </p>
            <p className="font-mono-hud text-sm font-bold tracking-[0.24em] text-[#FFF1C7]">
              {loadProgress}%
            </p>
          </div>
        ) : (
          <>
            <h1 className="worthiness-title">Are You Worthy?</h1>
            <WorthinessHoldButton
              chargeProgress={chargeProgress}
              charging={machineState === "CHARGING"}
              disabled={isLocked}
              onHoldStart={startHold}
              onHoldCancel={cancelHold}
              onSkipHold={triggerLaunch}
            />
          </>
        )}
      </div>

      {/* Pure #000000 blackout veil for seamless handoff to the homepage's black scroll start */}
      <div ref={blackoutRef} className="worthiness-blackout" aria-hidden="true" />
    </div>
  );
}
