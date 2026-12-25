import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown, FastForward } from "lucide-react";
import { RealityRevealOverlay } from "./RealityRevealOverlay";
import { createFloatingRocks, renderFloatingRocks } from "./engine/floatingRocks";
import { drawOrganicShockwave } from "./engine/impactEffects";
import { drawStormLightning } from "./engine/lightningV4";
import { createParticlePool, renderParticlePool } from "./engine/particlePool";
import { clamp, easeOutCubic, lerp, quadBezier, smoothstep } from "./engine/seededNoise";
import { drawSolarFireV4 } from "./engine/solarFireV4";

gsap.registerPlugin(ScrollTrigger);

interface SpriteSet {
  mountainValley: HTMLImageElement | null;
  ajayIdle: HTMLImageElement | null;
  ajayLean: HTMLImageElement | null;
  ajayLaunch: HTMLImageElement | null;
  ajayReach: HTMLImageElement | null;
  gokulIdle: HTMLImageElement | null;
  gokulLean: HTMLImageElement | null;
  gokulLaunch: HTMLImageElement | null;
  gokulReach: HTMLImageElement | null;
  grip: (HTMLImageElement | null)[]; // 0..6 => mutual-grip-01..07
  gripFinal: HTMLImageElement | null; // Final.png lock (cell 8 equivalent)
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  overscan = 1.06,
  ox = 0,
  oy = 0
) {
  const iw = img.naturalWidth || 16;
  const ih = img.naturalHeight || 9;
  const scale = Math.max(w / iw, h / ih) * overscan;
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (w - dw) * 0.5 + ox, (h - dh) * 0.5 + oy, dw, dh);
}

const DEV_STOPS = [0, 10, 20, 35, 45, 60, 70, 75, 82, 88, 96];

/**
 * TRACES'27 — THE CELESTIAL CONVERGENCE (2.5D Hybrid Motion Engine)
 *
 * Implements IMPLEMENT.md with THREE independent motion systems:
 * - System A (scrollProgress): Single ScrollTrigger master progression (0..1).
 * - System B (ambientTime): Continuous rAF world life (breathing, zero-G drift,
 *   rotating foreground rocks, drifting clouds, lightning, solar fire, mouse parallax).
 * - System C (autoActions): Reversible one-shot state machine for:
 *     1. Launch crouch -> push-off (~0.85s once scrolling crosses 15%)
 *     2. 8-Stage mutual forearm grip (~1.50s once scrolling crosses 68%)
 */
export function TeamConvergence({
  onSkipToTeam,
  onReady,
}: {
  onSkipToTeam?: () => void;
  onReady?: () => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  const [overlayProgress, setOverlayProgress] = useState(0);
  const [ambientTick, setAmbientTick] = useState(0);
  const [devOverride, setDevOverride] = useState<number | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );

  const storyProgressRef = useRef(0);
  const devOverrideRef = useRef<number | null>(null);
  devOverrideRef.current = devOverride;

  // Fine-pointer desktop parallax state (never drives React renders!)
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setIsTouch(Boolean(window.matchMedia?.("(hover: none) and (pointer: coarse)").matches));
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      onReady?.();
      return;
    }

    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const finePointer = Boolean(window.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
    const q = document.documentElement.dataset.quality;
    const dprCap = q === "LITE" ? 1 : isMobile ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const pool = createParticlePool(q === "LITE" ? 18 : isMobile ? 26 : 110);
    const rocks = createFloatingRocks(q === "LITE" ? 8 : isMobile ? 10 : 18);

    let width = 1;
    let height = 1;

    const resize = () => {
      width = Math.max(1, stage.clientWidth || window.innerWidth);
      height = Math.max(1, stage.clientHeight || window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer) return;
      pointerTargetRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerTargetRef.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const sprites: SpriteSet = {
      mountainValley: null,
      ajayIdle: null,
      ajayLean: null,
      ajayLaunch: null,
      ajayReach: null,
      gokulIdle: null,
      gokulLean: null,
      gokulLaunch: null,
      gokulReach: null,
      grip: [null, null, null, null, null, null, null],
      gripFinal: null,
    };

    const loadImg = (src: string, assign: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(() => assign(img));
        } else {
          assign(img);
        }
      };
      img.src = src;
    };

    loadImg("/assets/team-convergence-v3/environment/mountain-valley.jpg", (i) => (sprites.mountainValley = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/idle.webp", (i) => (sprites.ajayIdle = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/lean.webp", (i) => (sprites.ajayLean = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/launch.webp", (i) => (sprites.ajayLaunch = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/reach.webp", (i) => (sprites.ajayReach = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/idle.webp", (i) => (sprites.gokulIdle = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/lean.webp", (i) => (sprites.gokulLean = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/launch.webp", (i) => (sprites.gokulLaunch = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/reach.webp", (i) => (sprites.gokulReach = i));
    for (let k = 1; k <= 7; k++) {
      const idx = k - 1;
      loadImg(`/assets/team-convergence-v3/hands/mutual-grip-0${k}.webp`, (i) => (sprites.grip[idx] = i));
    }
    loadImg("/assets/team-convergence-v3/hands/mutual-grip-final.webp", (i) => (sprites.gripFinal = i));

    // System A: Single pinned ScrollTrigger master timeline
    let lastOverlaySent = -1;
    let inView = true;
    const ctxGsap = gsap.context(() => {
      stRef.current = ScrollTrigger.create({
        id: "traces-team-convergence",
        trigger: section,
        pin: stage,
        start: "top top",
        end: () =>
          "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 5.8 : 7.4)),
        scrub: 0.35,
        pinSpacing: true,
        refreshPriority: 10,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          inView = self.isActive || (self.progress > 0 && self.progress < 1);
        },
        onUpdate: (self) => {
          const p = self.progress;
          storyProgressRef.current = p;
          const activeP = devOverrideRef.current ?? p;
          const needsOverlay = activeP < 0.09 || activeP > 0.82;
          if (needsOverlay && Math.abs(activeP - lastOverlaySent) > 0.002) {
            lastOverlaySent = activeP;
            setOverlayProgress(activeP);
          } else if (!needsOverlay && lastOverlaySent !== 0.5) {
            lastOverlaySent = 0.5;
            setOverlayProgress(0.5);
          }
        },
      });
    }, sectionRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    onReady?.();

    const drawPose = (
      img: HTMLImageElement | null,
      anchorX: number,
      anchorY: number,
      targetH: number,
      opts: {
        pivot?: "foot" | "center";
        scaleY?: number;
        rotRad?: number;
        alpha: number;
        glowColor: string;
        glowBlur: number;
      }
    ) => {
      if (!img || opts.alpha <= 0.01) return;
      const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
      const drawH = targetH;
      const drawW = drawH * ratio;

      ctx.save();
      ctx.globalAlpha = opts.alpha;
      ctx.translate(anchorX, anchorY);
      if (opts.rotRad) ctx.rotate(opts.rotRad);
      ctx.scale(1, opts.scaleY ?? 1);
      if (opts.glowBlur > 1) {
        ctx.shadowColor = opts.glowColor;
        ctx.shadowBlur = opts.glowBlur;
      }
      if (opts.pivot === "center") {
        ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      } else {
        ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
      }
      ctx.restore();
    };

    const drawContactShadow = (x: number, y: number, rx: number, ry: number, alpha: number) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx);
      g.addColorStop(0, "rgba(6, 8, 12, 0.8)");
      g.addColorStop(1, "rgba(6, 8, 12, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // System C: Automatic Reversible Cinematic Action State Machine
    let launchAction = 0; // 0 -> 1 over ~0.85s once crossing 15%
    let launchActive = false;
    let gripAction = 0; // 0 -> 1 over ~1.50s once crossing 68%
    let gripActive = false;

    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let lastAmbientReactPush = 0;
    let hidden = document.hidden;
    const onVis = () => {
      hidden = document.hidden;
      prevMs = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);

    const renderFrame = (nowMs: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (hidden) return;
      // Pause expensive canvas drawing when completely offscreen (unless dev scrubber active)
      if (!inView && devOverrideRef.current === null && storyProgressRef.current <= 0.001) {
        prevMs = nowMs;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) * 0.001));
      prevMs = nowMs;
      const t = (nowMs - startMs) * 0.001;
      const p = devOverrideRef.current ?? storyProgressRef.current;
      const isPortrait = height > width * 1.05;

      // Ease fine-pointer parallax smoothly
      pointerCurrRef.current.x = lerp(pointerCurrRef.current.x, pointerTargetRef.current.x, dt * 4.2);
      pointerCurrRef.current.y = lerp(pointerCurrRef.current.y, pointerTargetRef.current.y, dt * 4.2);
      const px = pointerCurrRef.current.x;
      const py = pointerCurrRef.current.y;

      // Update System C automatic actions (reversible, never stuck!)
      if (devOverrideRef.current !== null) {
        // Direct deterministic scrubbing when using the dev slider
        launchAction = clamp((p - 0.15) / 0.14);
        gripAction = clamp((p - 0.68) / 0.15);
      } else {
        // Launch trigger at 15%, re-arm below 13%
        if (p >= 0.15 && !launchActive) launchActive = true;
        else if (p < 0.13) launchActive = false;
        const launchTarget = launchActive ? 1 : 0;
        const launchSpeed = launchActive ? 1 / 0.85 : 1 / 0.45;
        launchAction = clamp(
          launchAction + Math.sign(launchTarget - launchAction) * Math.min(Math.abs(launchTarget - launchAction), dt * launchSpeed)
        );

        // Grip trigger at 68%, re-arm below 65%
        if (p >= 0.68 && !gripActive) gripActive = true;
        else if (p < 0.65) gripActive = false;
        const gripTarget = gripActive ? 1 : 0;
        const gripSpeed = gripActive ? 1 / 1.5 : 1 / 0.5;
        gripAction = clamp(
          gripAction + Math.sign(gripTarget - gripAction) * Math.min(Math.abs(gripTarget - gripAction), dt * gripSpeed)
        );
      }

      // Gently nudge React only during Reality Reveal fracture animation (10Hz max, never 60fps!)
      if (p > 0.83 && nowMs - lastAmbientReactPush > 100) {
        lastAmbientReactPush = nowMs;
        setAmbientTick(t);
      }

      const energyAwaken = smoothstep(0.02, 0.16, p) * (1 - smoothstep(0.95, 1.0, p));

      // 0. Atmospheric sunset base (never blank/black!)
      const skyBase = ctx.createLinearGradient(0, 0, 0, height);
      skyBase.addColorStop(0, "#7c2310");
      skyBase.addColorStop(0.38, "#d1541a");
      skyBase.addColorStop(0.68, "#4c3b3c");
      skyBase.addColorStop(1, "#121b24");
      ctx.fillStyle = skyBase;
      ctx.fillRect(0, 0, width, height);

      // 1. Hand-painted mountain valley with gentle 2.5D parallax
      const camZoom =
        1.05 + smoothstep(0.15, 0.58, p) * 0.12 + smoothstep(0.58, 0.68, p) * 0.18;
      if (sprites.mountainValley && p < 0.92) {
        drawCover(
          ctx,
          sprites.mountainValley,
          width,
          height,
          camZoom,
          Math.sin(t * 0.12) * 8 - px * 10,
          Math.cos(t * 0.09) * 4 - py * 6 - smoothstep(0.3, 0.64, p) * 18
        );
      }

      // Ambient drifting sunlit cloud/mist haze
      const fogDrift = Math.sin(t * 0.35) * 24;
      const fg = ctx.createLinearGradient(0, height * 0.52, 0, height * 0.88);
      fg.addColorStop(0, "rgba(255, 224, 178, 0)");
      fg.addColorStop(0.5, `rgba(255, 212, 168, ${(0.1 + 0.04 * Math.sin(t * 0.7)).toFixed(3)})`);
      fg.addColorStop(1, "rgba(255, 200, 148, 0)");
      ctx.fillStyle = fg;
      ctx.fillRect(-40 + fogDrift, height * 0.52, width + 80, height * 0.36);

      // Elemental side illumination reflecting onto cliffs
      if (energyAwaken > 0.04 && p < 0.88) {
        ctx.save();
        const lt = ctx.createRadialGradient(width * 0.2, height * 0.62, 10, width * 0.2, height * 0.62, width * 0.36);
        lt.addColorStop(0, `rgba(0, 152, 255, ${(energyAwaken * 0.28).toFixed(3)})`);
        lt.addColorStop(1, "rgba(0, 60, 160, 0)");
        ctx.fillStyle = lt;
        ctx.fillRect(0, 0, width * 0.55, height);

        const rt = ctx.createRadialGradient(width * 0.8, height * 0.62, 10, width * 0.8, height * 0.62, width * 0.36);
        rt.addColorStop(0, `rgba(255, 144, 24, ${(energyAwaken * 0.28).toFixed(3)})`);
        rt.addColorStop(1, "rgba(200, 60, 10, 0)");
        ctx.fillStyle = rt;
        ctx.fillRect(width * 0.45, 0, width * 0.55, height);
        ctx.restore();
      }

      // 2. CHARACTER PHASES (0% -> 69%):
      //    - Awakening (0-15%)
      //    - Automatic Launch (launchAction 0..1 triggered at 15%)
      //    - Zero-Gravity Suspended Flight (30-58%) with out-of-phase drifting & floating rocks!
      //    - Approach push-in (58-68%)
      if (p < 0.7 && gripAction < 0.04) {
        const cliffY = height * (isPortrait ? 0.67 : 0.675);
        const leftCliffX = width * (isPortrait ? 0.2 : 0.19);
        const rightCliffX = width * (isPortrait ? 0.8 : 0.81);
        const standingH = Math.min(height * (isPortrait ? 0.34 : 0.43), width * (isPortrait ? 0.46 : 0.28));

        const inIdle = launchAction < 0.05;
        const inLean = launchAction >= 0.05 && launchAction < 0.42;
        const inLaunch = launchAction >= 0.42 && launchAction < 0.88;
        const inZeroG = launchAction >= 0.88;

        const flightT = clamp((p - 0.3) / 0.28);
        const approachT = smoothstep(0.58, 0.68, p);
        const zeroGDamp = 1 - approachT; // dampen idle bob as hands line up!

        // Out-of-phase Lusion zero-G floating drift (runs EVEN when user stops scrolling!)
        const driftAY = inZeroG ? Math.sin(t * 1.15) * 9 * zeroGDamp : 0;
        const driftGY = inZeroG ? Math.sin(t * 0.92 + 1.8) * 10 * zeroGDamp : 0;
        const rotA = inZeroG ? Math.sin(t * 0.85) * 0.032 * zeroGDamp : 0;
        const rotG = inZeroG ? Math.cos(t * 0.78 + 1.1) * 0.032 * zeroGDamp : 0;

        const breatheA = 1 + Math.sin(t * 2.15) * 0.012;
        const breatheG = 1 + Math.sin(t * 1.82 + 1.4) * 0.012;

        // Ground contact shadows while feet are planted
        const shadowA = (1 - smoothstep(0.4, 0.62, launchAction)) * 0.85;
        drawContactShadow(leftCliffX, cliffY + 4, standingH * 0.24, standingH * 0.045, shadowA);
        drawContactShadow(rightCliffX, cliffY + 4, standingH * 0.24, standingH * 0.045, shadowA);

        // Compute character world positions (diagonal on portrait phones!)
        let ajayX = leftCliffX;
        let ajayY = cliffY;
        let gokulX = rightCliffX;
        let gokulY = cliffY;

        if (inLaunch) {
          const lt = (launchAction - 0.42) / 0.46;
          ajayX = lerp(leftCliffX, width * 0.26, lt);
          ajayY = lerp(cliffY, cliffY - standingH * 0.22, lt);
          gokulX = lerp(rightCliffX, width * 0.74, lt);
          gokulY = lerp(cliffY, cliffY - standingH * 0.22, lt);
        } else if (inZeroG) {
          const ap = quadBezier(
            { x: width * 0.26, y: cliffY - standingH * 0.56 },
            { x: width * 0.31, y: height * (isPortrait ? 0.34 : 0.38) },
            { x: width * (isPortrait ? 0.32 : 0.36), y: height * (isPortrait ? 0.42 : 0.5) },
            easeOutCubic(flightT)
          );
          const gp = quadBezier(
            { x: width * 0.74, y: cliffY - standingH * 0.56 },
            { x: width * 0.69, y: height * (isPortrait ? 0.56 : 0.38) },
            { x: width * (isPortrait ? 0.68 : 0.64), y: height * (isPortrait ? 0.58 : 0.47) },
            easeOutCubic(flightT)
          );
          ajayX = lerp(ap.x, width * 0.31, approachT) - px * 16;
          ajayY = lerp(ap.y, height * 0.58, approachT) + driftAY - py * 10;
          gokulX = lerp(gp.x, width * 0.69, approachT) - px * 16;
          gokulY = lerp(gp.y, height * 0.41, approachT) + driftGY - py * 10;
        }

        const ajayImg = inIdle
          ? sprites.ajayIdle
          : inLean
            ? sprites.ajayLean ?? sprites.ajayIdle
            : inLaunch
              ? sprites.ajayLaunch ?? sprites.ajayIdle
              : sprites.ajayReach ?? sprites.ajayLaunch;
        const gokulImg = inIdle
          ? sprites.gokulIdle
          : inLean
            ? sprites.gokulLean ?? sprites.gokulIdle
            : inLaunch
              ? sprites.gokulLaunch ?? sprites.gokulIdle
              : sprites.gokulReach ?? sprites.gokulLaunch;

        const drawSize = inIdle
          ? standingH
          : inLean
            ? standingH * 0.72
            : inLaunch
              ? standingH * 0.86
              : standingH * lerp(0.76, isPortrait ? 1.12 : 1.28, approachT);

        // Background fractal lightning & soft curl-noise fire (BEHIND heroes)
        const charAlpha = 1 - smoothstep(0.65, 0.7, p);
        drawStormLightning(ctx, {
          x1: ajayX - standingH * 0.48,
          y1: ajayY - standingH * 0.82,
          x2: ajayX + standingH * 0.14,
          y2: inZeroG ? ajayY - standingH * 0.1 : cliffY,
          time: t,
          seed: 11,
          intensity: (0.42 + energyAwaken * 0.58) * charAlpha,
          baseWidth: isMobile ? 2.2 : 3.1,
          maxDepth: isMobile ? 3 : 4,
          branches: isMobile ? 3 : 5,
          jitter: 36,
        });

        drawSolarFireV4(ctx, {
          x: gokulX + (inZeroG ? drawSize * 0.14 : standingH * 0.08),
          y: gokulY - (inZeroG ? 0 : standingH * 0.36),
          dirX: inZeroG ? 1 : 0.25,
          dirY: inZeroG ? -0.18 : -1,
          length: standingH * (inZeroG ? 0.9 : 0.7),
          radius: standingH * 0.17,
          time: t,
          seed: 7,
          intensity: (0.5 + energyAwaken * 0.5) * charAlpha,
          puffs: isMobile ? 16 : 32,
        });

        drawPose(ajayImg, ajayX, ajayY, drawSize, {
          pivot: inZeroG ? "center" : "foot",
          scaleY: inIdle ? breatheA : 1,
          rotRad: rotA,
          alpha: charAlpha,
          glowColor: "rgba(0, 175, 255, 0.78)",
          glowBlur: 6 + energyAwaken * 14,
        });

        drawPose(gokulImg, gokulX, gokulY, drawSize, {
          pivot: inZeroG ? "center" : "foot",
          scaleY: inIdle ? breatheG : 1,
          rotRad: rotG,
          alpha: charAlpha,
          glowColor: "rgba(255, 162, 34, 0.78)",
          glowBlur: 6 + energyAwaken * 14,
        });

        // Takeoff cliff shockwaves (tied strictly to automatic launch progress!)
        if (launchAction >= 0.36 && launchAction <= 0.78) {
          const tp = (launchAction - 0.36) / 0.42;
          drawOrganicShockwave(ctx, leftCliffX, cliffY, (0.04 + tp * 0.18) * width, (1 - tp) * 0.85, 101);
          drawOrganicShockwave(ctx, rightCliffX, cliffY, (0.04 + tp * 0.18) * width, (1 - tp) * 0.85, 202);
        }

        // Lusion-inspired 2.5D floating rocks (strongest during Zero-Gravity flight!)
        const rockAlpha = smoothstep(0.18, 0.32, p) * (1 - smoothstep(0.6, 0.68, p));
        renderFloatingRocks(ctx, rocks, width, height, t, p, px, py, rockAlpha);
      }

      // 3. SCENE FIVE & SIX — AUTOMATIC 8-STAGE MUTUAL FOREARM GRIP (68% -> 86%)
      //    Runs automatically over ~1.50s once triggered so fingers finish wrapping!
      let shockNorm = 0;
      if (p >= 0.67 && p < 0.89) {
        const enterA = smoothstep(0.67, 0.695, p);
        const exitA = 1 - smoothstep(0.845, 0.89, p);
        const gripAlpha = enterA * exitA;

        // Map continuous automatic gripAction (0..1) -> exact 8 stages (0..7)
        const stageIdx = Math.min(7, Math.floor(gripAction * 8));
        const isFinalLock = stageIdx === 7;
        const activeImg = isFinalLock
          ? sprites.gripFinal
          : sprites.grip[stageIdx] ?? sprites.gripFinal;

        if (activeImg && gripAlpha > 0.01) {
          const ratio = (activeImg.naturalWidth || 748) / (activeImg.naturalHeight || 1004);
          const recoil = isFinalLock && p >= 0.81 && p <= 0.85 ? Math.sin(((p - 0.81) / 0.04) * Math.PI) * 3.5 : 0;
          const targetH = height * (isFinalLock ? 1.15 : 1.12);
          const targetW = targetH * ratio;
          const drawX = (width - targetW) * 0.5 + recoil;
          const drawY = (height - targetH) * 0.5;

          const aX = isFinalLock ? drawX + targetW * 0.3422 : width * 0.42;
          const aY = isFinalLock ? drawY + targetH * 0.4477 : height * 0.52;
          const gX = isFinalLock ? drawX + targetW * 0.5878 : width * 0.58;
          const gY = isFinalLock ? drawY + targetH * 0.4497 : height * 0.48;

          // Keep elemental effects subtle during contact, surge on final lock!
          const power = isFinalLock ? 1.0 : 0.42;
          drawStormLightning(ctx, {
            x1: aX - width * 0.34,
            y1: aY - height * 0.22,
            x2: aX,
            y2: aY,
            time: t,
            seed: 55,
            intensity: gripAlpha * power,
            baseWidth: isMobile ? 2.4 : 3.4,
            maxDepth: 4,
            branches: isMobile ? 2 : 5,
            jitter: 40,
          });
          drawSolarFireV4(ctx, {
            x: gX + targetW * 0.05,
            y: gY,
            dirX: 1,
            dirY: -0.32,
            length: width * 0.34,
            radius: targetH * 0.095,
            time: t,
            seed: 23,
            intensity: gripAlpha * power,
            puffs: isMobile ? 16 : 32,
          });

          if (isFinalLock && p >= 0.8 && p <= 0.88) {
            const sp = (p - 0.8) / 0.08;
            shockNorm = sp;
            drawOrganicShockwave(
              ctx,
              (aX + gX) * 0.5,
              (aY + gY) * 0.5,
              (0.06 + sp * 0.46) * Math.min(width, height),
              (1 - sp) * 0.88,
              777
            );
          }

          ctx.save();
          ctx.globalAlpha = gripAlpha;
          ctx.drawImage(activeImg, drawX, drawY, targetW, targetH);
          ctx.restore();
        }
      }

      renderParticlePool(ctx, pool, width, height, t, p, energyAwaken, shockNorm);
    };

    rafId = requestAnimationFrame(renderFrame);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      stRef.current = null;
      ctxGsap.revert();
    };
  }, [reducedMotion, onReady]);

  const handleSkip = () => {
    setDevOverride(null);
    if (onSkipToTeam) {
      onSkipToTeam();
    } else if (stRef.current) {
      window.scrollTo({ top: stRef.current.end + 4, behavior: "smooth" });
    } else {
      document.getElementById("team-roster")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (reducedMotion) {
    return (
      <section
        id="team-convergence"
        aria-label="The Celestial Convergence — Ajay × Gokul"
        className="conv-section relative min-h-[100dvh] w-full overflow-hidden"
      >
        <RealityRevealOverlay progress={0.96} onScrollToRoster={handleSkip} />
      </section>
    );
  }

  const activeProgress = devOverride ?? overlayProgress;

  return (
    <section
      ref={sectionRef}
      id="team-convergence"
      aria-label="The Celestial Convergence — Ajay × Gokul"
      className="conv-section"
    >
      <div ref={stageRef} className="conv-stage">
        <h2 className="sr-only">The Mortals Behind the Myth — AJAY × GOKUL</h2>

        <canvas ref={canvasRef} className="conv-canvas" aria-hidden="true" />
        <div className="conv-vignette" aria-hidden="true" />
        <div className="conv-grain" aria-hidden="true" />

        {/* SCENE 7 & 8 — REALITY REVEAL (Original Photos + Live HTML Typography) */}
        <RealityRevealOverlay
          progress={activeProgress}
          ambientTime={ambientTick}
          onScrollToRoster={handleSkip}
        />

        {/* Opening scroll prompt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+3.75rem))] z-[28] flex flex-col items-center gap-1.5 text-center transition-opacity duration-300 sm:bottom-8"
          style={{ opacity: Math.max(0, 1 - activeProgress / 0.08) }}
        >
          <p className="font-mono-hud text-[10px] font-semibold tracking-[0.32em] text-[#FFF1B8] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-[11px]">
            {isTouch ? "Swipe to Witness" : "Scroll to Witness"}
          </p>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#FFD47A]" />
        </div>

        {/* Skip Intro button */}
        <button
          type="button"
          onClick={handleSkip}
          className="conv-skip-btn"
          aria-label="Skip intro and jump to Student Coordinators"
        >
          <span>Skip Intro</span>
          <FastForward className="h-3 w-3" aria-hidden="true" />
        </button>

        {/* DEV-ONLY Timeline Inspector (completely stripped from production builds!) */}
        {import.meta.env.DEV ? (
          <div className="fixed bottom-4 left-4 z-[90] flex max-w-[92vw] flex-col gap-1.5 rounded-xl border border-amber-300/40 bg-black/80 px-3 py-2 text-[10px] text-amber-100 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono font-bold tracking-wider uppercase">
                DEV Scrub: {Math.round(activeProgress * 100)}%
              </span>
              {devOverride !== null ? (
                <button
                  type="button"
                  onClick={() => setDevOverride(null)}
                  className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200 hover:bg-amber-400/35"
                >
                  Release
                </button>
              ) : null}
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(activeProgress * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                setDevOverride(v);
                setOverlayProgress(v);
              }}
              aria-label="Inspect Celestial Convergence progress"
              className="w-60 accent-amber-400"
            />
            <div className="flex flex-wrap gap-1">
              {DEV_STOPS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    const v = pct / 100;
                    setDevOverride(v);
                    setOverlayProgress(v);
                  }}
                  className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] hover:bg-amber-400/25"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
