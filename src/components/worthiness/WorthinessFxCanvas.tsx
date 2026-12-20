import { useEffect, useRef } from "react";

export interface WorthinessFxController {
  setState: (opts: {
    charge: number;
    phase: "loading" | "ready" | "charging" | "strike" | "launch" | "done";
    hammerX?: number;
    hammerY?: number;
  }) => void;
  triggerStrike: (tx: number, ty: number) => void;
  stop: () => void;
}

interface Bolt {
  pts: { x: number; y: number }[];
  life: number;
  maxLife: number;
  width: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

function buildBolt(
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
    const off = (Math.random() - 0.5) * 2 * jitter * env;
    pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

/**
 * Procedural lightning & atmospheric dust/spark canvas for THE WORTHINESS TEST.
 * Quality-aware DPR & particle caps, pauses automatically when tab is hidden.
 */
export function WorthinessFxCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<WorthinessFxController | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const q = document.documentElement.dataset.quality;
    const reduced =
      q === "REDUCED_MOTION" ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const isMobile = window.innerWidth < 768;
    const dprCap = q === "LITE" ? 1 : q === "BALANCED" ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const maxParticles = reduced ? 0 : q === "LITE" ? 20 : isMobile ? 42 : 95;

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

    let charge = 0;
    let phase: "loading" | "ready" | "charging" | "strike" | "launch" | "done" = "loading";
    let hammerX = width * 0.5;
    let hammerY = height * 0.48;
    let strikeFlash = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let spawnAcc = 0;

    const bolts: Bolt[] = [];
    const particles: Particle[] = [];

    const drawBolt = (b: Bolt) => {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const trace = () => {
        ctx.beginPath();
        ctx.moveTo(b.pts[0]!.x, b.pts[0]!.y);
        for (let i = 1; i < b.pts.length; i++) {
          ctx.lineTo(b.pts[i]!.x, b.pts[i]!.y);
        }
      };
      trace();
      ctx.strokeStyle =
        b.color === "gold"
          ? `rgba(231, 188, 104, ${(a * 0.35).toFixed(3)})`
          : `rgba(67, 191, 255, ${(a * 0.42).toFixed(3)})`;
      ctx.lineWidth = b.width * 4.5;
      ctx.stroke();

      trace();
      ctx.strokeStyle =
        b.color === "gold"
          ? `rgba(255, 229, 161, ${(a * 0.85).toFixed(3)})`
          : `rgba(130, 233, 255, ${(a * 0.88).toFixed(3)})`;
      ctx.lineWidth = b.width * 1.9;
      ctx.stroke();

      trace();
      ctx.strokeStyle = `rgba(241, 252, 255, ${(a * 0.98).toFixed(3)})`;
      ctx.lineWidth = b.width * 0.75;
      ctx.stroke();
    };

    const emitAmbient = (dt: number) => {
      if (reduced || particles.length >= maxParticles) return;
      spawnAcc += dt * (phase === "charging" ? 32 + charge * 48 : 8);
      while (spawnAcc >= 1 && particles.length < maxParticles) {
        spawnAcc -= 1;
        const angle = Math.random() * Math.PI * 2;
        const dist = (phase === "charging" ? 90 + (1 - charge) * 180 : 120) + Math.random() * 140;
        const px = hammerX + Math.cos(angle) * dist;
        const py = hammerY + Math.sin(angle) * dist * 0.7;
        const toCenter = phase === "charging" ? 1 : 0;
        particles.push({
          x: px,
          y: py,
          vx: toCenter
            ? ((hammerX - px) / Math.max(40, dist)) * (1.2 + charge * 2.8)
            : (Math.random() - 0.5) * 0.4,
          vy: toCenter
            ? ((hammerY - py) / Math.max(40, dist)) * (1.2 + charge * 2.8)
            : -0.25 - Math.random() * 0.45,
          size: 0.9 + Math.random() * 1.8,
          life: 0.8 + Math.random() * 1.1,
          maxLife: 1.6,
          color: Math.random() < 0.45 ? "#FFE5A1" : "#82E9FF",
        });
      }
    };

    const loop = (now: number) => {
      if (document.hidden || phase === "done") {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      // Ambient distant sky bolt in upper-left occasionally
      if (!reduced && (phase === "ready" || phase === "loading") && Math.random() < 0.008) {
        bolts.push({
          pts: buildBolt(width * 0.24, -10, width * 0.31, height * 0.32, 7, 26),
          life: 0.16,
          maxLife: 0.18,
          width: 1.4,
          color: "blue",
        });
      }

      // Charging arcs connecting stone cracks -> hammer
      if (!reduced && phase === "charging") {
        const prob = 0.04 + charge * 0.28;
        if (Math.random() < prob) {
          const sx = hammerX + (Math.random() - 0.5) * (140 + charge * 120);
          const sy = hammerY + 46 + Math.random() * 44;
          bolts.push({
            pts: buildBolt(sx, sy, hammerX + (Math.random() - 0.5) * 40, hammerY, 5, 18),
            life: 0.12 + Math.random() * 0.08,
            maxLife: 0.18,
            width: 1.2 + charge * 1.1,
            color: Math.random() < charge * 0.35 ? "gold" : "blue",
          });
        }
        if (charge > 0.65 && Math.random() < 0.14) {
          bolts.push({
            pts: buildBolt(
              width * (0.28 + Math.random() * 0.44),
              -12,
              hammerX + (Math.random() - 0.5) * 28,
              hammerY - 12,
              8,
              32
            ),
            life: 0.14,
            maxLife: 0.16,
            width: 1.8,
            color: "blue",
          });
        }
      }

      // Launch energy trail from upper-right exit
      if (!reduced && phase === "launch" && Math.random() < 0.72) {
        bolts.push({
          pts: buildBolt(width * 0.5, height * 0.48, hammerX, hammerY, 6, 22),
          life: 0.22,
          maxLife: 0.26,
          width: 2.2,
          color: Math.random() < 0.35 ? "gold" : "blue",
        });
      }

      emitAmbient(dt);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      if (strikeFlash > 0) {
        strikeFlash = Math.max(0, strikeFlash - dt);
        const a = strikeFlash / 0.28;
        const g = ctx.createRadialGradient(hammerX, hammerY, 0, hammerX, hammerY, 220);
        g.addColorStop(0, `rgba(241, 252, 255, ${(a * 0.92).toFixed(3)})`);
        g.addColorStop(0.32, `rgba(67, 191, 255, ${(a * 0.55).toFixed(3)})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hammerX, hammerY, 220, 0, Math.PI * 2);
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

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]!;
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * (dt * 60);
        pt.y += pt.vy * (dt * 60);
        const a = Math.max(0, Math.min(1, pt.life / pt.maxLife));
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (rafId === null && phase !== "done" && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    controllerRef.current = {
      setState: (opts) => {
        charge = opts.charge;
        phase = opts.phase;
        if (typeof opts.hammerX === "number") hammerX = opts.hammerX;
        if (typeof opts.hammerY === "number") hammerY = opts.hammerY;
        start();
      },
      triggerStrike: (tx, ty) => {
        hammerX = tx;
        hammerY = ty;
        strikeFlash = 0.28;
        if (!reduced) {
          bolts.push({
            pts: buildBolt(tx - width * 0.14, -20, tx, ty, 9, 34),
            life: 0.34,
            maxLife: 0.34,
            width: 3.4,
            color: "blue",
          });
          bolts.push({
            pts: buildBolt(tx + width * 0.08, -20, tx, ty, 8, 28),
            life: 0.24,
            maxLife: 0.24,
            width: 2.0,
            color: "gold",
          });
        }
        for (let i = 0; i < (reduced ? 0 : isMobile ? 16 : 30); i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 5.5;
          particles.push({
            x: tx,
            y: ty,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.8,
            size: 1.4 + Math.random() * 2.2,
            life: 0.65 + Math.random() * 0.45,
            maxLife: 1.0,
            color: Math.random() < 0.5 ? "#FFE5A1" : "#82E9FF",
          });
        }
        start();
      },
      stop: () => {
        phase = "done";
        bolts.length = 0;
        particles.length = 0;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        ctx.clearRect(0, 0, width, height);
      },
    };

    const onVisibility = () => {
      if (document.hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && phase !== "done") {
        start();
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      controllerRef.current?.stop();
      controllerRef.current = null;
    };
  }, [controllerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[19] h-full w-full"
    />
  );
}
