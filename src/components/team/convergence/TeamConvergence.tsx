import { airPose, chargePose, walkDistance } from "./engine/motion";
import { makeAirSprite } from "./engine/airborne";
import { createIdle } from "./engine/idle";
import { skyLayers, groundFx, wind } from "./engine/atmosphere";
import { createValley } from "./engine/valley";
import { frameDuel, drawDawn } from "./engine/duel";
import { drawBodyAura, refreshOutline, type PoseImage } from "./engine/bodyAura";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
import { createFloatingRocks, renderFloatingRocks } from "./engine/floatingRocks";
import { drawTitle, titleTimeline, titleScroll } from "./engine/braceletTitle";
import { drawClasp, gripCamera, prepareGrip } from "./engine/clasp";
import { createStride } from "./engine/stride";
import { createParticlePool, renderParticlePool } from "./engine/particlePool";
import { clamp, lerp, smoothstep } from "./engine/seededNoise";


gsap.registerPlugin(ScrollTrigger);

interface SpriteSet {
  mountainValley: HTMLImageElement | null;
  ajayIdle: HTMLImageElement | null;
  ajayLaunch: HTMLImageElement | null;
  ajayReach: HTMLImageElement | null;
  gokulIdle: HTMLImageElement | null;
  gokulLaunch: HTMLImageElement | null;
  gokulReach: HTMLImageElement | null;
  catchFrame: ReturnType<typeof prepareGrip> | null;
  lock: ReturnType<typeof prepareGrip> | null;
}


// Map camera beats to the shared world clock.
function actionProgress(story: number) {
  if (story < 0.45) return story / 0.45 * 0.15;
  if (story < 0.52) return lerp(0.15, 0.204, (story - 0.45) / 0.07);
  if (story < 0.60) return lerp(0.204, 0.32, (story - 0.52) / 0.08);
  if (story < 0.79) return lerp(0.32, 0.68, (story - 0.60) / 0.19);
  return lerp(0.68, 0.84, (story - 0.79) / 0.14);
}

export function TeamConvergence({
  onReady,
}: {
  onSkipToTeam?: () => void;
  onReady?: () => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  const [promptProgress, setPromptProgress] = useState(0);
  const [isTouch, setIsTouch] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );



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

  useLayoutEffect(() => {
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
      ajayLaunch: null,
      ajayReach: null,
      gokulIdle: null,
      gokulLaunch: null,
      gokulReach: null,
      catchFrame: null,
      lock: null,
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

    let walkSheet: HTMLImageElement | undefined;
    const idleRigs: Partial<Record<"ajay" | "gokul", ReturnType<typeof createIdle>>> = {};
    let lastStory = -1;
    let motion = airPose(0);
    const airRigs = new Map<HTMLImageElement, ReturnType<typeof makeAirSprite>>();
    const walk: Partial<Record<"ajay" | "gokul", ReturnType<typeof createStride>>> = {};
    loadImg("/assets/team-convergence-v3/characters/walk.png", (sheet) => {
      walkSheet = sheet;
      delete idleRigs.ajay;
      delete idleRigs.gokul;
      walk.ajay = createStride(sheet, true);
      walk.gokul = createStride(sheet, false);
    });
    loadImg("/assets/team-convergence-v3/characters/ajay/idle.webp", (i) => (sprites.ajayIdle = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/launch.webp", (i) => (sprites.ajayLaunch = i));
    loadImg("/assets/team-convergence-v3/characters/ajay/reach.webp", (i) => (sprites.ajayReach = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/idle.webp", (i) => (sprites.gokulIdle = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/launch.webp", (i) => (sprites.gokulLaunch = i));
    loadImg("/assets/team-convergence-v3/characters/gokul/reach.webp", (i) => (sprites.gokulReach = i));
    const orientation = window.matchMedia("(max-aspect-ratio: 20/21)");
    const loadValley = () => {
      const portrait = orientation.matches;
      const name = portrait ? "dawn-portrait" : "dawn";
      loadImg(`/assets/team-convergence-v3/environment/${name}.png`, (img) => {
        if (portrait === orientation.matches) sprites.mountainValley = img;
      });
    };
    loadValley();
    orientation.addEventListener("change", loadValley);
    loadImg("/assets/team-convergence-v3/hands/catch.png", img => sprites.catchFrame = prepareGrip(img));
    loadImg("/assets/team-convergence-v3/hands/lock.png", img => sprites.lock = prepareGrip(img));


    // Keep the opening and closing frames alive while the stage is partially visible.
    let lastPromptSent = -1;
    let inView = true;
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    }, { rootMargin: "120px" });
    observer.observe(stage);
    let targetProgress = 0;
    const ctxGsap = gsap.context(() => {
      stRef.current = ScrollTrigger.create({
        id: "traces-team-convergence",
        trigger: section,
        pin: stage,
        start: "top top",
        end: () =>
          "+=" + Math.round(window.innerHeight * titleScroll(window.innerWidth)),

        pinSpacing: true,
        refreshPriority: 10,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => { targetProgress = self.progress; },
        onRefresh: (self) => { targetProgress = self.progress; },
      });
    }, sectionRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    onReady?.();

    const drawPose = (
      img: PoseImage | null,
      anchorX: number,
      anchorY: number,
      targetH: number,
      opts: {
        aura: number;
        rotRad?: number;
        alpha: number;
        planted: number;
        idle: boolean;
        storm: boolean;
        time: number;
        energy: number;
        glowColor: string;
        glowBlur: number;
      }
    ) => {
      if (!img || opts.alpha <= 0.01) return;
      const ratio = img.width / img.height;
      const drawH = targetH;
      const drawW = drawH * ratio;

      ctx.save();
      ctx.globalAlpha = opts.alpha;
      ctx.translate(anchorX, anchorY);
      if (opts.rotRad) ctx.rotate(opts.rotRad);

      ctx.save();
      if (opts.planted > 0) {
        // Keep the elemental light above the soles until takeoff.
        ctx.beginPath();
        ctx.rect(-drawW, -drawH, drawW * 2, drawH * (1.45 + 0.23 * (1 - opts.planted)));
        ctx.clip();
      }
      if (opts.aura > 0) {
        ctx.globalAlpha *= opts.aura;
        drawBodyAura(ctx, img, drawH, opts.storm, opts.time, opts.energy);
      }
      ctx.restore();
      if (opts.planted > 0 && opts.idle) {
        // Each idle sprite has a forward shoe and a slightly higher rear shoe.
        const side = opts.storm ? 1 : -1;
        const opacity = opts.alpha * opts.planted;
        drawContactShadow(-side * drawH * 0.108, drawH * 0.487, drawH * 0.065, drawH * 0.016, opacity);
        drawContactShadow(side * drawH * 0.094, drawH * 0.453, drawH * 0.092, drawH * 0.016, opacity);
      }
      if (opts.glowBlur > 1) {
        ctx.shadowColor = opts.glowColor;
        ctx.shadowBlur = opts.glowBlur;
        ctx.shadowOffsetY = -opts.planted * opts.glowBlur * 0.65;
      }
      ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    };

    const drawContactShadow = (x: number, y: number, rx: number, ry: number, alpha: number) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0.28, 0, 0, 1);
      g.addColorStop(0, "rgba(6, 8, 12, 0.8)");
      g.addColorStop(1, "rgba(6, 8, 12, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    let valley: ReturnType<typeof createValley> | undefined;
    let pullStart: number | null = null;
    let progress = targetProgress;
    let t = 0;
    let particleTime = 0;
    let rafId = 0;
    let prevMs = performance.now();
    let hidden = document.hidden;
    const onVis = () => {
      hidden = document.hidden;
      prevMs = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);

    const renderFrame = (nowMs: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (hidden) return;
      const dt = clamp((nowMs - prevMs) / 1000, 0, 0.06);
      prevMs = nowMs;
      if (!inView) {
        if (targetProgress === 0) pullStart = null;
        progress = targetProgress;
        return;
      }

      // Run the establishing shot once per entry, independently of scroll speed.
      if (!targetProgress && stage.getBoundingClientRect().top > height * 0.8) pullStart = null;
      if (pullStart === null && sprites.mountainValley &&
          (targetProgress > 0 || stage.getBoundingClientRect().top <= height * 0.2)) {
        pullStart = nowMs;
      }
      const pull = targetProgress > 0.45 ? 1
        : pullStart === null ? 0 : clamp((nowMs - pullStart) / 500);
      const target = pull < 1 ? 0 : targetProgress;
      progress = lerp(progress, target, 1 - Math.exp(-dt * 12));
      if (Math.abs(progress - target) < 0.0001) progress = target;
      t += dt;
      const { story, title } = titleTimeline(progress, window.innerWidth);
      // Scroll-driven writing: advances letter-by-letter only as the user scrolls down.
      const writing = smoothstep(0.6, 0.96, title);
      const p = actionProgress(story);
      const overlay = Math.min(story, 0.08);
      if (overlay !== lastPromptSent) {
        lastPromptSent = overlay;
        setPromptProgress(overlay);
      }
      const isPortrait = height > width * 1.05;

      // Ease fine-pointer parallax smoothly
      pointerCurrRef.current.x = lerp(pointerCurrRef.current.x, pointerTargetRef.current.x, dt * 4.2);
      pointerCurrRef.current.y = lerp(pointerCurrRef.current.y, pointerTargetRef.current.y, dt * 4.2);
      const px = pointerCurrRef.current.x;
      const py = pointerCurrRef.current.y;



      const stormOpacity = chargePose(story, true).aura;
      const fireOpacity = chargePose(story, false).aura;
      const exchange = smoothstep(0.259, 0.295, story) * (1 - smoothstep(0.295, 0.326, story));
      const energyAwaken = (0.65 * smoothstep(0.005, 0.04, p) + 0.28 * exchange
        + 0.35 * smoothstep(0.115, 0.16, p)) * (1 - smoothstep(0.95, 1.0, p));

      particleTime += dt * (0.7 + energyAwaken * 0.9);

      // Smoothly cross-fade the valley & clasped hands out into the pillar background (title 0.02 -> 0.24)
      const sceneAlpha = 1 - smoothstep(0.02, 0.24, title);
      if (sceneAlpha <= 0.002) {
        ctx.clearRect(0, 0, width, height);
        drawTitle(ctx, width, height, title, t, writing);
        return;
      }
      if (title > 0) {
        ctx.clearRect(0, 0, width, height);
      }

      // A warm sky remains visible while the valley texture decodes.
      const skyBase = ctx.createLinearGradient(0, 0, 0, height);
      skyBase.addColorStop(0, "#7c2310");
      skyBase.addColorStop(0.38, "#d1541a");
      skyBase.addColorStop(0.68, "#4c3b3c");
      skyBase.addColorStop(1, "#121b24");
      ctx.fillStyle = skyBase;
      ctx.fillRect(0, 0, width, height);

      // 1. Hand-painted mountain valley with gentle 2.5D parallax
      const camZoom =
        1.05 + smoothstep(0.204, 0.58, p) * 0.12 + smoothstep(0.58, 0.68, p) * 0.18;
      // Keep both ledges in view while grounded, then resume the flight framing.
      const airborne = smoothstep(0.204, 0.32, p);
      const valleyRatio = isPortrait ? 9 / 16 : 16 / 9;
      const coverW = Math.max(width, height * valleyRatio) * camZoom;
      const coverH = coverW / valleyRatio;
      const groundedW = Math.min(coverW, width * 1.18);
      const valleyW = lerp(groundedW, coverW, airborne);
      const valleyH = isPortrait ? Math.max(height * 1.23, Math.min(coverH, height * 1.42))
        : lerp(Math.min(coverH, height * 1.16), coverH, airborne);
      const offsetX = (Math.sin(t * 0.12) * 8 - px * 10) * Math.min(1, width / 760);
      const offsetY = (isPortrait ? height * 0.075 * (1 - airborne) : 0) + Math.cos(t * 0.09) * 4 - py * 6 - smoothstep(0.3, 0.64, p) * 18;
      const standingH = Math.min(height * (isPortrait ? 0.34 : 0.43), width * (isPortrait ? 0.46 : 0.28));
      const walkProgress = smoothstep(0.32, 0.45, story);
      const walkT = walkDistance(walkProgress);
      const startX = Math.max(width * (isPortrait ? 0.165 : 0.145), width * 0.337 - standingH * 0.91);
      // Ground anchors must not move outward when the camera zooms during flight.
      const edgeX = width / 2 - groundedW * (isPortrait ? 0.092 : 0.161) - standingH * 0.155;
      const left = lerp(startX, edgeX, walkT);
      const floor = isPortrait ? lerp(0.092, 0.078, walkT) : lerp(0.187, 0.157, walkT);
      const feet = height / 2 + valleyH * floor + offsetY;
      const skyTop = (height - valleyH) / 2 + offsetY;
      const sunY = skyTop + valleyH * ((isPortrait ? 0.443 : 0.394) - 0.071 * smoothstep(0, 1, pull) - 0.043 * smoothstep(0, 0.325, story));
      ctx.save();
      frameDuel(ctx, width, height, story, pull, sunY, startX, feet, standingH);
      const closeH = Math.min(standingH * 1.48, width * 0.54);
      const grip = gripCamera(sprites.lock ? story : Math.min(0.78, story), width, height, closeH);
      const punch = smoothstep(0.755, 0.79, story) * (1 - smoothstep(0.79, 0.823, story));
      const actorTransform = ctx.getTransform();
      if (punch > 0 || grip.zoom > 0) {
        ctx.translate(width * 0.5, height * 0.45);
        const scale = 1 + punch * 0.52 + grip.zoom * 0.55;
        ctx.scale(scale, scale);
        ctx.translate(-width * 0.5, -height * 0.45);
      }
      if (sprites.mountainValley) {
        ctx.globalAlpha = 1 - smoothstep(0.87, 0.93, p);
        if (valley === undefined && q !== "LITE") {
          try { valley = createValley(); } catch { valley = null; }
        }
        const skyLeft = (width - valleyW) / 2 + offsetX;
        const pan = smoothstep(0.04, 0.12, story) - 2 * smoothstep(0.15, 0.224, story)
          + smoothstep(0.249, 0.303, story);
        const backdrop = valley?.render(sprites.mountainValley, t, pan + px * 0.14,
          width - left + offsetX - skyLeft, feet - standingH * 0.64 - skyTop,
          valleyW, valleyH, standingH, energyAwaken * (1 - airborne)) ?? sprites.mountainValley;
        ctx.drawImage(backdrop, skyLeft, skyTop, valleyW, valleyH);
        drawDawn(ctx, width / 2 + offsetX, skyTop, valleyW, valleyH, sunY, t, isPortrait);
        skyLayers(ctx, width, height, sunY, t, story);
        ctx.globalAlpha = 1;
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
      if (energyAwaken > 0.04) {
        ctx.save();
        ctx.globalAlpha = 1 - smoothstep(0.83, 0.9, p);
        const lt = ctx.createRadialGradient(width * 0.2, height * 0.62, 10, width * 0.2, height * 0.62, width * 0.36);
        lt.addColorStop(0, `rgba(0, 152, 255, ${(stormOpacity * energyAwaken * 0.28).toFixed(3)})`);
        lt.addColorStop(1, "rgba(0, 60, 160, 0)");
        ctx.fillStyle = lt;
        ctx.fillRect(0, 0, width * 0.55, height);

        const rt = ctx.createRadialGradient(width * 0.8, height * 0.62, 10, width * 0.8, height * 0.62, width * 0.36);
        rt.addColorStop(0, `rgba(255, 144, 24, ${(fireOpacity * energyAwaken * 0.28).toFixed(3)})`);
        rt.addColorStop(1, "rgba(200, 60, 10, 0)");
        ctx.fillStyle = rt;
        ctx.fillRect(width * 0.45, 0, width * 0.55, height);
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      if (story > 0.038 && grip.zoom < 1 && story < 0.93) {
        // The grip camera already scales the characters. Keep the extra
        // background zoom off their arms so the wrist seam stays fixed.
        if (story > 0.8) {
          ctx.setTransform(actorTransform);
          const scale = 1 + punch * 0.52 * (1 - smoothstep(0.8, 0.813, story));
          ctx.translate(width * 0.5, height * 0.45);
          ctx.scale(scale, scale);
          ctx.translate(-width * 0.5, -height * 0.45);
        }
        const cliffY = lerp(feet, height * (isPortrait ? 0.67 : 0.675), airborne);
        const onFoot = story >= 0.32 && story < 0.52;
        const leftCliffX = left + offsetX;
        const rightCliffX = width - left + offsetX;
        const crouch = smoothstep(0.45, 0.496, story);
        const launch = smoothstep(0.501, 0.526, story);
        const flying = smoothstep(0.544, 0.588, story);
        if (story !== lastStory) {
          motion = airPose(story);
          lastStory = story;
        }
        const lift = airborne;
        const flight = clamp((story - 0.52) / 0.24);
        const approach = smoothstep(0.555, 0.68, p);
        const drift = lift * (1 - approach);
        const shadow = 0.85 * (1 - smoothstep(0.2, 0.235, p));
        drawContactShadow(leftCliffX, cliffY - standingH * 0.02, standingH * 0.23, standingH * 0.042, shadow * 0.72);
        drawContactShadow(rightCliffX, cliffY - standingH * 0.02, standingH * 0.23, standingH * 0.042, shadow * 0.72);

        // Account for the much wider silhouettes of the reaching poses.
        const flightH = Math.min(standingH * 0.66, width * 0.255);
        const drawSize = lerp(standingH * (onFoot ? 1 : 1 - launch * 0.14),
          lerp(flightH, grip.size, approach), flying);
        const arc = 4 * flight * (1 - flight);
        const launchY = cliffY - drawSize / 2;
        const centerY = lerp(launchY, height * 0.51, lift) - standingH * (arc * 0.23 + motion.height * 0.28);
        const spread = lerp(Math.max(width / 2 - left - width * 0.052, flightH * 0.79),
          flightH * 0.81 + width * 0.023, flight);
        const push = onFoot ? 0 : standingH * (isPortrait ? 0.055 : 0.19) * launch * (1 - lift);
        // Track the inner fingertips as the camera moves in, including on tall phones.
        const ajayX = push + lerp(leftCliffX, width / 2 - lerp(spread, closeH * 0.68 + width * 0.012, approach), lift) - px * 12 * drift;
        const gokulX = -push + lerp(rightCliffX, width / 2 + lerp(spread, closeH * 0.80 + width * 0.012, approach), lift) - px * 12 * drift;
        const separation = (isPortrait ? 0.048 : 0.024) * height * arc;
        const ajayY = lerp(centerY - separation, height * 0.45 + closeH * 0.37 - width * 0.01, approach)
          + (Math.sin(t * 1.15) * 7 - py * 8) * drift;
        const gokulY = lerp(centerY + separation, height * 0.45 + closeH * 0.35 + width * 0.01, approach)
          + (Math.sin(t * 0.92 + 1.8) * 8 - py * 8) * drift;

        const rockAlpha = smoothstep(0.174, 0.29, p) * (1 - smoothstep(0.59, 0.68, p));
        renderFloatingRocks(ctx, rocks, width, height, t, p, px, py, rockAlpha);
        const drawActor = (side: "ajay" | "gokul", x: number, y: number) => {
          const blue = side === "ajay";
          const aura = (blue ? stormOpacity : fireOpacity) * (1 - smoothstep(0.78, 0.808, story));
          const angle = (blue ? 0.36 : -0.28) * grip.align;
          // Cuff centres in the original reach drawings, measured from the sprite centre.
          const wx = blue ? 0.47 : -0.54;
          const wy = blue ? -0.311 : -0.295;
          const gap = (blue ? -1 : 1) * 0.197 * (1 - grip.align);
          const wristX = grip.cx + drawSize * (gap - wx * Math.cos(angle) + wy * Math.sin(angle));
          // Bring the cuffs onto separate tracks before the fingers cross.
          const reachY = lerp(blue ? 0.005 : 0, blue ? -0.04 : 0.032, smoothstep(0.795, 0.808, story));
          const offsetY = lerp(reachY, blue ? -0.009 : 0.01, smoothstep(0.81, 0.815, story));
          const wristY = grip.cy + drawSize * (offsetY - wx * Math.sin(angle) - wy * Math.cos(angle));
          x = lerp(x, wristX, grip.align);
          y = lerp(y, wristY, grip.align);
          groundFx(ctx, blue ? leftCliffX : rightCliffX, feet, standingH, blue, story, t, walkT, aura);
          const travel = (edgeX - startX) / standingH;
          const slope = valleyH * (isPortrait ? -0.014 : -0.03) / Math.max(1, edgeX - startX);
          // Skip offscreen sprites during the individual close-ups.
          const transform = ctx.getTransform();
          const screenX = transform.a * x + transform.e;
          const margin = standingH * 0.72 * transform.a;
          if (story < 0.32 && (screenX < -margin || screenX > canvas.width + margin)) return;
          if (aura > 0) wind(ctx, x, y, drawSize, blue, story, t, isMobile, aura);
          const idle = sprites[`${side}Idle`];
          const jumping = sprites[`${side}Launch`] ?? idle;
          const reaching = sprites[`${side}Reach`] ?? jumping;
          const gait = onFoot
            ? walk[side]?.(walkProgress, crouch, launch, travel, slope) : undefined;
          // Keep the same leading shoulder from takeoff through the catch.
          let img: PoseImage | null = gait?.image ?? (story < 0.52 ? idle
            : flying >= 0.5 ? reaching : jumping);
          const isIdle = img === idle;
          let padding = 1;
          if (isIdle && idle) {
            const rig = idleRigs[side] ??= createIdle(idle, blue, walkSheet);
            img = rig(story, t);
          } else if (img instanceof HTMLImageElement) {
            let rig = airRigs.get(img);
            if (!rig) {
              const kind = img === jumping ? "Launch" : "Reach";
              rig = makeAirSprite(img, blue, kind);
              airRigs.set(img, rig);
            }
            const frame = rig(motion);
            img = frame.image;
            padding = frame.margin;
          }
          if (img && !gait) refreshOutline(img, story, t);
          const rotation = (Math.sin(blue ? t * 0.85 : t * 0.78 + 1.1) * 0.032
            + (blue ? 1 : -1) * motion.angle) * drift;
          if (gait) {
            for (const foot of gait.contacts) {
              drawContactShadow(x + foot.x * drawSize, y + (0.5 + foot.y) * drawSize,
                drawSize * 0.11, drawSize * 0.016, foot.weight);
            }
          }
          ctx.save();
          if (grip.close > 0) {
            // Taper each forearm inside the opaque part of the painted grip.
            const edge = blue ? 0 : width;
            const seam = (distance: number) => grip.cx + (blue ? -1 : 1) * drawSize * distance;
            ctx.beginPath();
            ctx.moveTo(edge, 0);
            // Leave room for Ajay's profile above the forearm.
            const upperEdge = seam(blue ? 0.19 : 0.25);
            ctx.lineTo(upperEdge, 0);
            ctx.lineTo(upperEdge, grip.cy - drawSize * 0.05);
            ctx.lineTo(seam(0.17), grip.cy - drawSize * 0.022);
            ctx.lineTo(seam(0.17), grip.cy + drawSize * 0.035);
            ctx.lineTo(seam(0.25), grip.cy + drawSize * 0.062);
            ctx.lineTo(seam(0.25), height);
            ctx.lineTo(edge, height);
            ctx.clip();
          }
          drawPose(img, x, y, drawSize * padding, {
            aura,
            rotRad: rotation + angle,
            alpha: 1,
            idle: isIdle,
            planted: 1 - smoothstep(0.205, 0.235, p),
            storm: blue,
            time: t,
            energy: energyAwaken,
            glowColor: blue ? "rgba(0, 175, 255, 0.78)" : "rgba(255, 162, 34, 0.78)",
            glowBlur: (6 + energyAwaken * 14) * aura,
          });
          ctx.restore();
        };
        drawActor("ajay", ajayX, ajayY);
        drawActor("gokul", gokulX, gokulY);

      }

      ctx.restore();

      if (grip.close > 0 && sprites.lock) {
        drawClasp(ctx, sprites.catchFrame, sprites.lock, grip, story);
      }

      if (story > 0.025) {
        renderParticlePool(ctx, pool, width, height, t, p, energyAwaken, particleTime, stormOpacity, fireOpacity);
      }

      // Soft circular/oval iris blink transition right across the Launch -> Reach pose switch (story ~0.544 -> 0.588, peak at 0.566)
      const blinkWave = smoothstep(0.544, 0.566, story) * (1 - smoothstep(0.566, 0.588, story));
      if (blinkWave > 0.002) {
        const open = 1 - blinkWave;
        const maxR = Math.hypot(width, height) * 0.62;
        const innerR = Math.max(0, maxR * open * 0.62);
        const outerR = Math.max(24, maxR * (0.14 + 0.96 * open));
        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(1.12, 0.86);
        const iris = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
        const centerDark = Math.max(0, (blinkWave - 0.72) / 0.28);
        iris.addColorStop(0, `rgba(2, 4, 8, ${(centerDark * 0.96).toFixed(3)})`);
        iris.addColorStop(0.55, `rgba(2, 4, 8, ${(0.72 * blinkWave).toFixed(3)})`);
        iris.addColorStop(1, `rgba(2, 4, 8, ${(0.98 * Math.min(1, blinkWave * 1.35)).toFixed(3)})`);
        ctx.fillStyle = iris;
        ctx.fillRect(-width, -height, width * 2, height * 2);
        ctx.restore();
      }

      if (sceneAlpha < 0.999) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = `rgba(0, 0, 0, ${sceneAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      if (title > 0) drawTitle(ctx, width, height, title, t, writing);
    };

    rafId = requestAnimationFrame(renderFrame);
    const stageObserver = new ResizeObserver(resize);
    stageObserver.observe(stage);
    window.addEventListener("resize", resize);

    return () => {
      stageObserver.disconnect();
      valley?.dispose();
      orientation.removeEventListener("change", loadValley);
      observer.disconnect();
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      stRef.current = null;
      ctxGsap.revert();
    };
  }, [reducedMotion, onReady]);

  if (reducedMotion) {
    return (
      <section id="team-convergence" className="conv-section flex min-h-[100dvh] items-center justify-center">
        <h2 className="font-serif text-[9vw] font-bold">
          <span className="text-sky-300">AJAY</span> X <span className="text-orange-300">GOKUL</span>
        </h2>
      </section>
    );
  }


  return (
    <section
      key="animated"
      ref={sectionRef}
      id="team-convergence"
      aria-label="The Celestial Convergence â€” Ajay Ã— Gokul"
      className="conv-section"
    >
      <div ref={stageRef} className="conv-stage">
        <h2 className="sr-only">AJAY X GOKUL</h2>

        <canvas ref={canvasRef} className="conv-canvas" aria-hidden="true" />
        <div className="conv-vignette" aria-hidden="true" />
        <div className="conv-grain" aria-hidden="true" />

        {/* Opening scroll prompt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+3.75rem))] z-[28] flex flex-col items-center gap-1.5 text-center transition-opacity duration-300 sm:bottom-8"
          style={{ opacity: Math.max(0, 1 - promptProgress / 0.08) }}
        >
          <p className="font-mono-hud text-[10px] font-semibold tracking-[0.32em] text-[#FFF1B8] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-[11px]">
            {isTouch ? "Swipe to Witness" : "Scroll to Witness"}
          </p>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#FFD47A]" />
        </div>
      </div>
    </section>
  );
}
