import { useEffect, useRef } from "react";

export interface FxController {
  setPhase: (phase: "off" | "charge" | "flight" | "impact" | "done", hammerX?: number, hammerY?: number) => void;
  triggerImpact: (x: number, y: number) => void;
  clear: () => void;
}

interface Fragment {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  isSpark: boolean;
}

interface TrailBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  width: number;
}

function buildFractalBolt(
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
    const env = Math.sin(t * Math.PI);
    const offset = (Math.random() - 0.5) * 2 * jitter * env;
    pts.push({ x: x1 + dx * t + nx * offset, y: y1 + dy * t + ny * offset });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

/**
 * Dedicated procedural lightning & impact fragment canvas for Mjölnir's Awakening.
 * Completely independent of the existing CustomCursor lightning trail.
 */
export function AwakeningFxCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<FxController | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const q = document.documentElement.dataset.quality;
    const dprCap = q === "LITE" ? 1 : q === "BALANCED" ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let mode: "off" | "charge" | "flight" | "impact" | "done" = "off";
    let hammerPos = { x: width * 0.98, y: height * 0.02 };
    let prevHammerPos = { ...hammerPos };
    let impactBurstLife = 0;
    let impactPos = { x: width * 0.5, y: height * 0.62 };
    let rafId: number | null = null;
    let lastTime = performance.now();

    const bolts: TrailBolt[] = [];
    const fragments: Fragment[] = [];

    const drawBolt = (b: TrailBolt) => {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(b.points[0]!.x, b.points[0]!.y);
        for (let i = 1; i < b.points.length; i++) {
          ctx.lineTo(b.points[i]!.x, b.points[i]!.y);
        }
      };

      // Wide outer #0066FF glow
      trace();
      ctx.strokeStyle = `rgba(0, 102, 255, ${(a * 0.45).toFixed(3)})`;
      ctx.lineWidth = b.width * 5;
      ctx.stroke();

      // Secondary #00BFFF glow
      trace();
      ctx.strokeStyle = `rgba(0, 191, 255, ${(a * 0.72).toFixed(3)})`;
      ctx.lineWidth = b.width * 2.4;
      ctx.stroke();

      // Inner #7DEBFF + #F0FCFF core
      trace();
      ctx.strokeStyle = `rgba(240, 252, 255, ${(a * 0.98).toFixed(3)})`;
      ctx.lineWidth = b.width * 0.8;
      ctx.stroke();
    };

    const emitImpact = (x: number, y: number) => {
      impactPos = { x, y };
      impactBurstLife = 0.24;

      // Radial branching electric arcs at contact surface
      const arcCount = isMobile ? 7 : 11;
      for (let i = 0; i < arcCount; i++) {
        const ang = (Math.PI * 2 * i) / arcCount + (Math.random() - 0.5) * 0.4;
        const len = 70 + Math.random() * (isMobile ? 90 : 170);
        bolts.push({
          points: buildFractalBolt(
            x,
            y,
            x + Math.cos(ang) * len,
            y + Math.sin(ang) * len * 0.55,
            6,
            24
          ),
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.34,
          width: 2.2,
        });
      }

      // Gravity-affected stone fragments & electric sparks
      const count = isMobile ? 14 : 28;
      for (let i = 0; i < count; i++) {
        const isSpark = i % 2 === 0;
        const ang = -Math.PI + Math.random() * Math.PI;
        const spd = isSpark ? 3.5 + Math.random() * 7.5 : 2 + Math.random() * 5.2;
        const maxLife = isSpark ? 0.35 + Math.random() * 0.35 : 0.65 + Math.random() * 0.55;
        fragments.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          size: isSpark ? 1.8 + Math.random() * 2.2 : 3.2 + Math.random() * 4.5,
          life: maxLife,
          maxLife,
          color: isSpark ? (Math.random() < 0.35 ? "#FFD166" : "#7DEBFF") : "#64748B",
          isSpark,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      if (mode === "charge") {
        // Disturbance in extreme top-right corner
        const ox = width * 0.96;
        const oy = height * 0.04;
        const glow = ctx.createRadialGradient(ox, oy, 0, ox, oy, 160);
        glow.addColorStop(0, "rgba(240, 252, 255, 0.55)");
        glow.addColorStop(0.28, "rgba(0, 191, 255, 0.32)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ox, oy, 160, 0, Math.PI * 2);
        ctx.fill();

        if (Math.random() < 0.45) {
          const ang = Math.PI * 0.55 + Math.random() * Math.PI * 0.4;
          const len = 50 + Math.random() * 110;
          bolts.push({
            points: buildFractalBolt(
              ox,
              oy,
              ox + Math.cos(ang) * len,
              oy + Math.sin(ang) * len,
              5,
              18
            ),
            life: 0.14 + Math.random() * 0.08,
            maxLife: 0.2,
            width: 1.6,
          });
        }
      }

      if (mode === "flight") {
        // Pulling fractal lightning directly from top-right through hammer trajectory
        if (Math.hypot(hammerPos.x - prevHammerPos.x, hammerPos.y - prevHammerPos.y) > 4) {
          bolts.push({
            points: buildFractalBolt(
              prevHammerPos.x,
              prevHammerPos.y,
              hammerPos.x,
              hammerPos.y,
              6,
              22
            ),
            life: 0.22 + Math.random() * 0.12,
            maxLife: 0.32,
            width: 2.6,
          });
          if (Math.random() < 0.65) {
            bolts.push({
              points: buildFractalBolt(
                width * 1.02,
                -20,
                hammerPos.x,
                hammerPos.y,
                8,
                34
              ),
              life: 0.12 + Math.random() * 0.06,
              maxLife: 0.18,
              width: 1.9,
            });
          }
          prevHammerPos = { ...hammerPos };
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      if (impactBurstLife > 0) {
        impactBurstLife = Math.max(0, impactBurstLife - dt);
        const a = impactBurstLife / 0.24;
        const r = 180 * (1.2 - a * 0.4);
        const g = ctx.createRadialGradient(impactPos.x, impactPos.y, 0, impactPos.x, impactPos.y, r);
        g.addColorStop(0, `rgba(240, 252, 255, ${(a * 0.92).toFixed(3)})`);
        g.addColorStop(0.28, `rgba(0, 191, 255, ${(a * 0.58).toFixed(3)})`);
        g.addColorStop(0.65, `rgba(0, 102, 255, ${(a * 0.25).toFixed(3)})`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(impactPos.x, impactPos.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]!;
        b.life -= dt;
        if (b.life <= 0) {
          bolts.splice(i, 1);
          continue;
        }
        drawBolt(b);
      }

      ctx.restore();

      for (let i = fragments.length - 1; i >= 0; i--) {
        const f = fragments[i]!;
        f.life -= dt;
        if (f.life <= 0) {
          fragments.splice(i, 1);
          continue;
        }
        f.x += f.vx * (dt * 60);
        f.y += f.vy * (dt * 60);
        f.vy += 0.22 * (dt * 60);
        f.rot += f.vrot;
        const a = Math.max(0, f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.fillStyle = f.color;
        if (f.isSpark) {
          ctx.fillRect(-f.size, -0.9, f.size * 2, 1.8);
        } else {
          ctx.fillRect(-f.size * 0.5, -f.size * 0.35, f.size, f.size * 0.7);
        }
        ctx.restore();
      }

      if (mode === "charge" || mode === "flight" || impactBurstLife > 0 || bolts.length > 0 || fragments.length > 0) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    controllerRef.current = {
      setPhase: (next, hx, hy) => {
        mode = next;
        if (typeof hx === "number" && typeof hy === "number") {
          hammerPos = { x: hx, y: hy };
        }
        if (next === "charge" || next === "flight" || next === "impact") {
          startLoop();
        }
      },
      triggerImpact: (x, y) => {
        mode = "impact";
        emitImpact(x, y);
        startLoop();
      },
      clear: () => {
        mode = "done";
        bolts.length = 0;
        fragments.length = 0;
        impactBurstLife = 0;
        ctx.clearRect(0, 0, width, height);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
    };

    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      controllerRef.current = null;
    };
  }, [controllerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[32] h-full w-full"
    />
  );
}
