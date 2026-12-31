import { type MutableRefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ThorCharacter } from "./cursor/ThorCharacter";
import type { SharedPointer } from "./LightingCursor";

const INTERACTIVE_SELECTOR =
  'a, button, input:not([type="text"]):not([type="search"]):not([type="email"]):not([type="password"]), select, textarea, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .cursor-pointer, article.hud-panel';

const TEXT_INPUT_SELECTOR =
  'input[type="text"], input[type="search"], input[type="email"], input[type="password"], input:not([type]), textarea, [contenteditable="true"]';

// Native scrollbar hit tests target the scroll container itself. Its client
// box excludes the scrollbar, including a left-hand scrollbar in RTL layouts.
function overScrollbar(e: MouseEvent) {
  const el = e.target;
  if (!(el instanceof HTMLElement)) return false;
  if (el === document.documentElement || el === document.body) {
    const root = document.documentElement;
    return e.clientX >= root.clientWidth || e.clientY >= root.clientHeight;
  }
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h || (w === el.clientWidth && h === el.clientHeight)) return false;
  const style = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const x = (e.clientX - rect.left) * w / rect.width;
  const y = (e.clientY - rect.top) * h / rect.height;
  const inVertical = /^(auto|scroll)$/.test(style.overflowY) &&
    ((x >= parseFloat(style.borderLeftWidth) && x < el.clientLeft) ||
     (x >= el.clientLeft + el.clientWidth && x < w - parseFloat(style.borderRightWidth)));
  const inHorizontal = /^(auto|scroll)$/.test(style.overflowX) &&
    y >= el.clientTop + el.clientHeight && y < h - parseFloat(style.borderBottomWidth);
  return inVertical || inHorizontal;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ArcBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

const MAX_SPARKS = 110;
const MAX_ARCS = 40;

function buildLightningPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const offset = (Math.random() - 0.5) * 2 * jitter * envelope;
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

export function CustomCursor({ pointerRef, portalTarget }: {
  pointerRef?: MutableRefObject<SharedPointer>;
  portalTarget?: HTMLElement | null;
}) {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const canvas = canvasRef.current;
    if (!dot || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let dpr = Math.min(
      window.devicePixelRatio || 1,
      document.documentElement.dataset.quality === "LITE" ? 1 : 1.25
    );
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      dpr = Math.min(
        window.devicePixelRatio || 1,
        document.documentElement.dataset.quality === "LITE" ? 1 : 1.25
      );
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
    let mouseX = initial?.active ? initial.x : -100;
    let mouseY = initial?.active ? initial.y : -100;
    let prevEmitX = mouseX;
    let prevEmitY = mouseY;
    let ringX = mouseX;
    let ringY = mouseY;
    let lastRingX = -9999;
    let lastRingY = -9999;
    let dotDirty = Boolean(initial?.active);
    let visible = false;
    let isHovering = false;
    let isStriking = false;
    let isTextInput = false;
    let facing: 1 | -1 = 1;
    let currentTilt = 0;
    let idleTimer: number | null = null;
    let strikeTimer: number | null = null;
    let rafId: number | null = null;
    let lastFrameTime = performance.now();

    const sparks: Spark[] = [];
    const arcs: ArcBolt[] = [];

    const setCursorStateClass = (
      state: "idle" | "flying" | "hover" | "striking"
    ) => {
      dot.classList.remove(
        "thor-cursor-idle",
        "thor-cursor-flying",
        "thor-cursor-hover",
        "thor-cursor-striking"
      );
      dot.classList.add(`thor-cursor-${state}`);
    };

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      dot.style.opacity = next && !isTextInput ? "1" : "0";
    };

    setCursorStateClass("idle");

    if (initial?.active) {
      setVisible(true);
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      dotDirty = false;
    }

    const emitSparks = (x: number, y: number, dx: number, dy: number, speed: number) => {
      if (reducedMotion) return;

      const count = Math.min(isHovering ? 7 : 5, Math.max(2, Math.floor(speed / 6)));
      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        const angle = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 2.4;
        const mag = 1.1 + Math.random() * Math.min(5.2, speed * 0.15 + 1.6);
        const r = Math.random();
        const color = r < 0.48 ? "#38bdf8" : r < 0.8 ? "#ffd166" : "#f0f9ff";
        const maxLife = 0.24 + Math.random() * 0.26;
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: maxLife,
          maxLife,
          size: 1.3 + Math.random() * 1.8,
          color,
        });
      }

      // Emit crackling branching lightning arcs along the cursor path
      if (speed > 4 && Math.random() < (isHovering ? 0.85 : 0.72)) {
        if (arcs.length >= MAX_ARCS) arcs.shift();
        const isGold = Math.random() < 0.3;
        arcs.push({
          points: buildLightningPoints(prevEmitX, prevEmitY, x, y, 6, Math.min(22, speed * 0.55 + 7)),
          life: 0.14 + Math.random() * 0.09,
          maxLife: 0.19,
          color: isGold ? "#ffd166" : "#38bdf8",
          width: isGold ? 1.8 : 2.1,
        });

        // Side fork bolts radiating off the cursor
        if (Math.random() < 0.5 && arcs.length < MAX_ARCS) {
          const forkAngle = Math.random() * Math.PI * 2;
          const forkLen = 18 + Math.random() * 34;
          arcs.push({
            points: buildLightningPoints(
              x,
              y,
              x + Math.cos(forkAngle) * forkLen,
              y + Math.sin(forkAngle) * forkLen,
              4,
              11
            ),
            life: 0.11 + Math.random() * 0.07,
            maxLife: 0.16,
            color: Math.random() < 0.25 ? "#ffd166" : "#38bdf8",
            width: 1.25,
          });
        }
      }
    };

    const updateFrame = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      if (dotDirty) {
        dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
        dotDirty = false;
      }

      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.22;
      ringY += dy * 0.22;

      // Render electric ambient lighting halo + lightning bolts + sparks
      ctx.clearRect(0, 0, width, height);
      if (visible || sparks.length > 0 || arcs.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // Ambient Thor lightning glow around the live cursor
        if (visible && !reducedMotion) {
          const haloRadius = isHovering ? 120 : 90;
          const halo = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, haloRadius);
          halo.addColorStop(0, "rgba(240, 249, 255, 0.22)");
          halo.addColorStop(0.18, "rgba(56, 189, 248, 0.18)");
          halo.addColorStop(0.45, "rgba(255, 209, 102, 0.07)");
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(mouseX, mouseY, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw jagged lightning bolts
        for (let i = arcs.length - 1; i >= 0; i--) {
          const arc = arcs[i]!;
          arc.life -= dt;
          if (arc.life <= 0) {
            arcs.splice(i, 1);
            continue;
          }
          const alpha = Math.max(0, arc.life / arc.maxLife);

          // Outer glow pass
          ctx.beginPath();
          ctx.moveTo(arc.points[0]!.x, arc.points[0]!.y);
          for (let p = 1; p < arc.points.length; p++) {
            ctx.lineTo(arc.points[p]!.x, arc.points[p]!.y);
          }
          ctx.strokeStyle =
            arc.color === "#ffd166"
              ? `rgba(255, 209, 102, ${(alpha * 0.6).toFixed(3)})`
              : `rgba(56, 189, 248, ${(alpha * 0.65).toFixed(3)})`;
          ctx.lineWidth = arc.width * 2.8;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();

          // Bright white-hot core
          ctx.strokeStyle = `rgba(240, 249, 255, ${(alpha * 0.95).toFixed(3)})`;
          ctx.lineWidth = arc.width * 0.8;
          ctx.stroke();
        }

        // Draw crackling spark streaks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]!;
          s.life -= dt;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          const tailX = s.x;
          const tailY = s.y;
          s.x += s.vx * (dt * 60);
          s.y += s.vy * (dt * 60);
          s.vx *= 0.94;
          s.vy = s.vy * 0.94 + 0.04; // gentle gravity drift

          const alpha = Math.max(0, s.life / s.maxLife);
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(s.x, s.y);
          ctx.strokeStyle =
            s.color === "#ffd166"
              ? `rgba(255, 209, 102, ${alpha.toFixed(3)})`
              : s.color === "#f0f9ff"
                ? `rgba(240, 249, 255, ${alpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.lineWidth = s.size * alpha + 0.4;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        ctx.restore();
      }

      if (
        Math.abs(dx) > 0.15 ||
        Math.abs(dy) > 0.15 ||
        dotDirty ||
        sparks.length > 0 ||
        arcs.length > 0
      ) {
        rafId = window.requestAnimationFrame(updateFrame);
      } else {
        rafId = null;
      }
    };

    const scheduleFrame = () => {
      if (rafId === null && !document.hidden) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    let nativeScroll = false;
    const syncScrollbar = (e: PointerEvent) => {
      // Browsers can consume pointerup during a native thumb drag.
      const hide = (nativeScroll && !!e.buttons) || overScrollbar(e);
      if (hide !== nativeScroll) {
        nativeScroll = hide;
        dot.style.visibility = canvas.style.visibility = hide ? "hidden" : "";
        if (hide) {
          setVisible(false);
          sparks.length = arcs.length = 0;
          ctx.clearRect(0, 0, width, height);
        }
      }
      return hide;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (syncScrollbar(e)) return;
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") {
        setVisible(false);
        return;
      }
      const nextX = e.clientX;
      const nextY = e.clientY;
      if (!visible) {
        ringX = nextX;
        ringY = nextY;
        prevEmitX = nextX;
        prevEmitY = nextY;
        lastRingX = -9999;
        lastRingY = -9999;
        setVisible(true);
      }

      const moveDx = nextX - prevEmitX;
      const moveDy = nextY - prevEmitY;
      const speed = Math.hypot(moveDx, moveDy);
      if (speed >= 3) {
        emitSparks(nextX, nextY, moveDx, moveDy, speed);


        if (!isStriking && !isHovering) {
          setCursorStateClass("flying");
        }
        if (idleTimer !== null) window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          if (!isStriking && !isHovering) {
            setCursorStateClass("idle");
          }
        }, 480);

        prevEmitX = nextX;
        prevEmitY = nextY;
      }

      mouseX = nextX;
      mouseY = nextY;
      dotDirty = true;
      scheduleFrame();
    };

    const onMouseLeave = () => {
      setVisible(false);
      isHovering = false;
      isStriking = false;
      isTextInput = false;
      dot.classList.remove("thor-cursor-hidden-text");
      document.documentElement.classList.remove("thor-cursor-text-mode");
      setCursorStateClass("idle");
    };

    const onMouseOver = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest(TEXT_INPUT_SELECTOR)) {
        isTextInput = true;
        dot.classList.add("thor-cursor-hidden-text");
        document.documentElement.classList.add("thor-cursor-text-mode");
        return;
      }
      if (e.target.closest(INTERACTIVE_SELECTOR)) {
        isHovering = true;
        if (!isStriking) setCursorStateClass("hover");
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest(TEXT_INPUT_SELECTOR)) {
        if (e.relatedTarget instanceof Element && e.relatedTarget.closest(TEXT_INPUT_SELECTOR)) {
          return;
        }
        isTextInput = false;
        dot.classList.remove("thor-cursor-hidden-text");
        document.documentElement.classList.remove("thor-cursor-text-mode");
        dot.style.opacity = visible ? "1" : "0";
      }
      if (!e.target.closest(INTERACTIVE_SELECTOR)) return;
      if (e.relatedTarget instanceof Element && e.relatedTarget.closest(INTERACTIVE_SELECTOR)) {
        return;
      }
      isHovering = false;
      if (!isStriking) setCursorStateClass("flying");
    };

    const emitClickThunder = (x: number, y: number) => {
      if (reducedMotion) return;

      // Radial thunderbolts bursting out from Mjölnir impact point
      const boltCount = 6;
      for (let i = 0; i < boltCount; i++) {
        if (arcs.length >= MAX_ARCS) arcs.shift();
        const angle = (Math.PI * 2 * i) / boltCount + (Math.random() - 0.5) * 0.45;
        const len = 36 + Math.random() * 44;
        const isGold = i % 2 === 1;
        const life = 0.24 + Math.random() * 0.14;
        arcs.push({
          points: buildLightningPoints(
            x,
            y,
            x + Math.cos(angle) * len,
            y + Math.sin(angle) * len,
            5,
            14
          ),
          life,
          maxLife: life,
          color: isGold ? "#ffd166" : "#38bdf8",
          width: isGold ? 1.8 : 2.3,
        });
      }

      // Electric sparks exploding radially on strike
      for (let i = 0; i < 16; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.2 + Math.random() * 5.2;
        const r = Math.random();
        const color = r < 0.52 ? "#38bdf8" : r < 0.84 ? "#ffd166" : "#ffffff";
        const maxLife = 0.26 + Math.random() * 0.22;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          size: 1.5 + Math.random() * 2.1,
          color,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (syncScrollbar(e) || e.button !== 0 || isTextInput || reducedMotion) return;
      emitClickThunder(e.clientX, e.clientY);
      if (strikeTimer !== null) window.clearTimeout(strikeTimer);
      isStriking = true;
      // Cleanly restart CSS animation on rapid repeated clicks without blocking click action
      dot.classList.remove("thor-cursor-striking");
      void dot.offsetWidth;
      setCursorStateClass("striking");
      strikeTimer = window.setTimeout(() => {
        isStriking = false;
        setCursorStateClass(isHovering ? "hover" : "idle");
        strikeTimer = null;
      }, 280);
    };

    const onWindowBlur = () => {
      setVisible(false);
      isStriking = false;
      isHovering = false;
      setCursorStateClass("idle");
      if (strikeTimer !== null) {
        window.clearTimeout(strikeTimer);
        strikeTimer = null;
      }
    };

    const restoreCursor = () => {
      document.documentElement.classList.remove("has-custom-cursor");
    };
    const onContextLost = () => {
      restoreCursor();
      setEnabled(false);
    };
    canvas.addEventListener("contextlost", onContextLost);
    document.documentElement.classList.add("has-custom-cursor");
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("resize", resize);
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);

    return () => {
      restoreCursor();
      canvas.removeEventListener("contextlost", onContextLost);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", resize);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      document.documentElement.classList.remove("thor-cursor-text-mode");
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      if (strikeTimer !== null) window.clearTimeout(strikeTimer);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled, pointerRef, portalTarget]);

  if (!enabled || typeof document === "undefined") return null;

  return createPortal(
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2147483646]"
      />
      <div ref={dotRef} aria-hidden="true" className="thor-cursor-anchor thor-cursor-idle">
        <ThorCharacter />
      </div>
    </>,
    portalTarget ?? document.body
  );
}
