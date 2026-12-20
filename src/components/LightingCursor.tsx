import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

export interface SharedPointer {
  x: number;
  y: number;
  active: boolean;
}

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .cursor-pointer, article.hud-panel';

const TRAIL_MAX_AGE_MS = 420;
const MIN_POINT_DIST_SQ = 2.25;

/**
 * Luminous golden comet lighting cursor with a smooth tapering light trail.
 * Active on all non-welcome views and whenever a modal/sidebar is open.
 */
export function LightingCursor({
  theme,
  pointerRef,
}: {
  theme: "dark" | "light";
  pointerRef?: MutableRefObject<SharedPointer>;
}) {
  const [enabled, setEnabled] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<"dark" | "light">(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const initial = pointerRef?.current;
    let mouseX = initial?.active ? initial.x : -200;
    let mouseY = initial?.active ? initial.y : -200;
    let visible = Boolean(initial?.active);
    let targetHover = 0;
    let hoverScale = 0;
    let trail: TrailPoint[] = [];
    let rafId: number | null = null;

    const drawRibbonPass = (
      points: TrailPoint[],
      now: number,
      maxWidth: number,
      colorFn: (alpha: number) => string
    ) => {
      if (points.length < 2) return;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1]!;
        const curr = points[i]!;
        const age = now - curr.t;
        const life = Math.max(0, 1 - age / TRAIL_MAX_AGE_MS);
        if (life <= 0) continue;

        const taper = Math.pow(life, 1.35);
        ctx.strokeStyle = colorFn(life);
        ctx.lineWidth = Math.max(0.4, maxWidth * taper);

        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
        } else {
          const p0 = points[i - 2]!;
          const midPrevX = (p0.x + prev.x) * 0.5;
          const midPrevY = (p0.y + prev.y) * 0.5;
          const midCurrX = (prev.x + curr.x) * 0.5;
          const midCurrY = (prev.y + curr.y) * 0.5;
          ctx.moveTo(midPrevX, midPrevY);
          ctx.quadraticCurveTo(prev.x, prev.y, midCurrX, midCurrY);
        }
        ctx.stroke();
      }

      // Connect smoothly into the live cursor head
      const last = points[points.length - 1]!;
      const headLife = Math.max(0, 1 - (now - last.t) / TRAIL_MAX_AGE_MS);
      if (headLife > 0) {
        ctx.strokeStyle = colorFn(headLife);
        ctx.lineWidth = Math.max(0.6, maxWidth * Math.pow(headLife, 1.2));
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(mouseX, mouseY);
        ctx.stroke();
      }
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Prune expired points
      const cutoff = now - TRAIL_MAX_AGE_MS;
      while (trail.length > 0 && trail[0]!.t < cutoff) {
        trail.shift();
      }

      hoverScale += (targetHover - hoverScale) * 0.18;
      if (Math.abs(targetHover - hoverScale) < 0.005) {
        hoverScale = targetHover;
      }

      if (visible) {
        const isDark = themeRef.current === "dark";
        const hoverBoost = 1 + hoverScale * 0.25;

        ctx.save();
        ctx.globalCompositeOperation = isDark ? "lighter" : "source-over";

        if (trail.length >= 2) {
          if (isDark) {
            drawRibbonPass(trail, now, 22 * hoverBoost, (a) => `rgba(214, 168, 79, ${(a * a * 0.2).toFixed(3)})`);
            drawRibbonPass(trail, now, 10 * hoverBoost, (a) => `rgba(255, 214, 102, ${(a * 0.52).toFixed(3)})`);
            drawRibbonPass(trail, now, 4 * hoverBoost, (a) => `rgba(255, 248, 214, ${(a * 0.9).toFixed(3)})`);
          } else {
            drawRibbonPass(trail, now, 17 * hoverBoost, (a) => `rgba(217, 119, 6, ${(a * a * 0.16).toFixed(3)})`);
            drawRibbonPass(trail, now, 8.5 * hoverBoost, (a) => `rgba(217, 119, 6, ${(a * 0.52).toFixed(3)})`);
            drawRibbonPass(trail, now, 3.2 * hoverBoost, (a) => `rgba(251, 191, 36, ${(a * 0.9).toFixed(3)})`);
          }
        }

        // Outer ambient lighting halo
        const haloRadius = (isDark ? 64 : 32) * hoverBoost;
        const halo = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, haloRadius);
        if (isDark) {
          halo.addColorStop(0, "rgba(255, 252, 232, 0.95)");
          halo.addColorStop(0.09, "rgba(255, 232, 138, 0.85)");
          halo.addColorStop(0.2, "rgba(245, 200, 92, 0.42)");
          halo.addColorStop(0.42, "rgba(182, 200, 168, 0.13)");
          halo.addColorStop(0.7, "rgba(128, 175, 165, 0.05)");
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        } else {
          halo.addColorStop(0, "rgba(255, 250, 224, 0.98)");
          halo.addColorStop(0.18, "rgba(245, 158, 11, 0.72)");
          halo.addColorStop(0.45, "rgba(217, 119, 6, 0.24)");
          halo.addColorStop(1, "rgba(217, 119, 6, 0)");
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright core
        const coreRadius = (isDark ? 7.5 : 5) * hoverBoost;
        const core = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, coreRadius);
        core.addColorStop(0, "rgba(255, 255, 248, 1)");
        core.addColorStop(0.55, isDark ? "rgba(255, 240, 175, 0.82)" : "rgba(254, 240, 138, 0.9)");
        core.addColorStop(1, isDark ? "rgba(255, 210, 96, 0)" : "rgba(217, 119, 6, 0)");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, coreRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      if (trail.length > 0 || hoverScale !== targetHover) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    };

    const scheduleFrame = () => {
      if (rafId === null && !document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (visible) {
      scheduleFrame();
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") {
        visible = false;
        trail = [];
        scheduleFrame();
        return;
      }

      const now = performance.now();
      mouseX = e.clientX;
      mouseY = e.clientY;
      visible = true;

      const last = trail[trail.length - 1];
      if (!last) {
        trail.push({ x: mouseX, y: mouseY, t: now });
      } else {
        const dx = mouseX - last.x;
        const dy = mouseY - last.y;
        if (dx * dx + dy * dy >= MIN_POINT_DIST_SQ || now - last.t > 18) {
          trail.push({ x: mouseX, y: mouseY, t: now });
          if (trail.length > 64) trail.shift();
        }
      }

      scheduleFrame();
    };

    const onMouseLeave = () => {
      visible = false;
      targetHover = 0;
      trail = [];
      scheduleFrame();
    };

    const onMouseOver = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(INTERACTIVE_SELECTOR)) {
        targetHover = 1;
        scheduleFrame();
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(INTERACTIVE_SELECTOR)) return;
      if (e.relatedTarget instanceof Element && e.relatedTarget.closest(INTERACTIVE_SELECTOR)) {
        return;
      }
      targetHover = 0;
      scheduleFrame();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", resize);
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled, pointerRef]);

  if (!enabled || typeof document === "undefined") return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2147483647]"
    />,
    document.body
  );
}
