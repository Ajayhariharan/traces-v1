import { type MutableRefObject, useEffect, useRef } from "react";
import { siteConfig } from "@/config/site";

interface RelicDef {
  id: string;
  src: string;
  width: string;
  baseAngleDeg: number;
  baseRotDeg: number;
  swayDeg: number;
  dropDelayMs: number;
}

const RELICS: RelicDef[] = [
  {
    id: "scroll",
    src: siteConfig.logos.relics.scroll,
    width: "6.4%",
    baseAngleDeg: -145,
    baseRotDeg: -6,
    swayDeg: 3.5,
    dropDelayMs: 950,
  },
  {
    id: "compass",
    src: siteConfig.logos.relics.compass,
    width: "6.1%",
    baseAngleDeg: -85,
    baseRotDeg: 5,
    swayDeg: 4,
    dropDelayMs: 1040,
  },
  {
    id: "medallion",
    src: siteConfig.logos.relics.medallion,
    width: "5.7%",
    baseAngleDeg: -25,
    baseRotDeg: 6,
    swayDeg: 3.5,
    dropDelayMs: 1120,
  },
  {
    id: "key",
    src: siteConfig.logos.relics.key,
    width: "6.1%",
    baseAngleDeg: 35,
    baseRotDeg: -10,
    swayDeg: 4,
    dropDelayMs: 1180,
  },
  {
    id: "tablet",
    src: siteConfig.logos.relics.tablet,
    width: "5.5%",
    baseAngleDeg: 95,
    baseRotDeg: 5,
    swayDeg: 3,
    dropDelayMs: 1260,
  },
  {
    id: "crystal",
    src: siteConfig.logos.relics.crystal,
    width: "5.9%",
    baseAngleDeg: 155,
    baseRotDeg: -8,
    swayDeg: 3.5,
    dropDelayMs: 1340,
  },
];

// Ellipse centered on the stone altar inside the locked 16:9 hero stage
const ORBIT_CX = 50.6;
const ORBIT_CY = 67.5;
const ORBIT_RX = 22.0;
const ORBIT_RY = 9.5;
const DROP_DURATION_MS = 850;
const ORBIT_PERIOD_MS = 28_000;
const ORBIT_START_MS = 1_550;
const ORBIT_RAMP_MS = 1_600;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

const RELIC_SCATTER: Array<[number, number]> = [
  [-28, -22], // scroll -> left-up
  [6, -30],   // compass -> up-right
  [30, -14],  // medallion -> right-up
  [28, 22],   // key -> right-down
  [-10, 28],  // tablet -> down-left
  [-30, 14],  // crystal -> left-down
];

/**
 * Renders 6 separate relic PNGs as direct siblings inside the locked 16:9 hero stage
 * so z-index 24 passes BEHIND the stone pedestal (z-25) and z-index 26 passes IN FRONT.
 * Optional scatterRef (0..1) drives outward 3D parallax dispersion during pinned scroll.
 */
export function OrbitingRelics({
  scatterRef,
}: {
  scatterRef?: MutableRefObject<number>;
}) {
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const applyPosition = (
      idx: number,
      angleRad: number,
      dropProgress: number,
      elapsedSec: number
    ) => {
      const el = itemRefs.current[idx];
      const img = imgRefs.current[idx];
      const relic = RELICS[idx]!;
      if (!el || !img) return;

      const cosA = Math.cos(angleRad);
      const sinA = Math.sin(angleRad);
      // depth: -1 at very back (behind stone), +1 at very front (in front of stone)
      const depth = sinA;
      const depthNorm = (depth + 1) * 0.5; // 0..1

      const scatter = scatterRef ? Math.max(0, Math.min(1, scatterRef.current)) : 0;
      const [sx, sy] = RELIC_SCATTER[idx]!;
      const leftPct = ORBIT_CX + ORBIT_RX * cosA + sx * scatter;
      const bobPct = Math.sin(elapsedSec * 1.4 + idx * 1.15) * 0.65;
      const topPct = ORBIT_CY + ORBIT_RY * sinA + bobPct + sy * scatter;

      const eased = easeOutCubic(dropProgress);
      const dropOffsetVh = (1 - eased) * -82;
      const scale =
        (0.78 + depthNorm * 0.28) * (0.86 + eased * 0.14) * (1 + scatter * 0.52);
      const opacity =
        Math.min(1, dropProgress / 0.22) *
        (0.76 + depthNorm * 0.24) *
        Math.max(0, 1 - scatter * 1.3);
      const zIndex = depth >= 0 ? 26 : 24;
      const tilt =
        relic.baseRotDeg +
        Math.sin(elapsedSec * 0.95 + idx * 1.7) * relic.swayDeg +
        scatter * (idx % 2 === 0 ? -18 : 18);

      el.style.left = `${leftPct.toFixed(2)}%`;
      el.style.top = `${topPct.toFixed(2)}%`;
      el.style.zIndex = String(zIndex);
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(-50%, calc(-50% + ${dropOffsetVh.toFixed(2)}vh), 0) scale(${scale.toFixed(3)})`;
      img.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
    };

    if (reducedMotion) {
      RELICS.forEach((relic, idx) => {
        applyPosition(idx, (relic.baseAngleDeg * Math.PI) / 180, 1, 0);
      });
      return;
    }

    const startTime = performance.now();
    const omega = (Math.PI * 2) / ORBIT_PERIOD_MS;
    let rafId = 0;

    const tick = (now: number) => {
      if (!document.hidden) {
        const elapsedMs = now - startTime;
        const elapsedSec = elapsedMs * 0.001;

        // Integrate smoothly ramped angular offset so orbit accelerates gently from rest
        let orbitOffsetRad = 0;
        if (elapsedMs > ORBIT_START_MS) {
          const t = elapsedMs - ORBIT_START_MS;
          if (t < ORBIT_RAMP_MS) {
            orbitOffsetRad = omega * (t * t) / (2 * ORBIT_RAMP_MS);
          } else {
            orbitOffsetRad = omega * (ORBIT_RAMP_MS * 0.5 + (t - ORBIT_RAMP_MS));
          }
        }

        for (let i = 0; i < RELICS.length; i++) {
          const relic = RELICS[i]!;
          const rawDrop = (elapsedMs - relic.dropDelayMs) / DROP_DURATION_MS;
          const dropProgress = Math.max(0, Math.min(1, rawDrop));
          const angleRad = (relic.baseAngleDeg * Math.PI) / 180 + orbitOffsetRad;
          applyPosition(i, angleRad, dropProgress, elapsedSec);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <>
      {RELICS.map((relic, idx) => (
        <div
          key={relic.id}
          ref={(node) => {
            itemRefs.current[idx] = node;
          }}
          aria-hidden="true"
          style={{
            width: relic.width,
            opacity: 0,
            willChange: "transform, opacity, left, top",
          }}
          className="pointer-events-none absolute select-none"
        >
          <img
            ref={(node) => {
              imgRefs.current[idx] = node;
            }}
            src={relic.src}
            alt=""
            draggable={false}
            style={{
              filter:
                "brightness(0.92) saturate(0.92) drop-shadow(0 6px 14px rgba(56, 189, 248, 0.28))",
              willChange: "transform",
            }}
            className="block h-auto w-full object-contain"
          />
        </div>
      ))}
    </>
  );
}
