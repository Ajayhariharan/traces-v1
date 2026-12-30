import { useEffect, useState } from "react";

export type QualityLevel = "HIGH" | "BALANCED" | "LITE" | "REDUCED_MOTION";

export interface QualityConfig {
  level: QualityLevel;
  particleScale: number;
  dprCap: number;
  enableSecondaryBolts: boolean;
  enableHeavyBlur: boolean;
}

const QUALITY_PRESETS: Record<QualityLevel, QualityConfig> = {
  HIGH: {
    level: "HIGH",
    particleScale: 1.0,
    dprCap: 1.5,
    enableSecondaryBolts: true,
    enableHeavyBlur: true,
  },
  BALANCED: {
    level: "BALANCED",
    particleScale: 0.6,
    dprCap: 1.25,
    enableSecondaryBolts: true,
    enableHeavyBlur: false,
  },
  LITE: {
    level: "LITE",
    particleScale: 0.28,
    dprCap: 1.0,
    enableSecondaryBolts: false,
    enableHeavyBlur: false,
  },
  REDUCED_MOTION: {
    level: "REDUCED_MOTION",
    particleScale: 0,
    dprCap: 1.0,
    enableSecondaryBolts: false,
    enableHeavyBlur: false,
  },
};

export function getQualityConfig(level: QualityLevel): QualityConfig {
  return QUALITY_PRESETS[level];
}

export function detectInitialQuality(): QualityLevel {
  if (typeof window === "undefined") return "HIGH";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return "REDUCED_MOTION";
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
    connection?: { saveData?: boolean };
  };

  if (nav.connection?.saveData) return "LITE";
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return "LITE";
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
    return "LITE";
  }
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4) {
    return "BALANCED";
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 6) {
    return "BALANCED";
  }

  const isFineDesktop =
    Boolean(window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) &&
    window.innerWidth >= 1024;

  if (isFineDesktop) return "HIGH";
  return "BALANCED";
}

/**
 * Runtime adaptive visual-quality hook with rolling FPS monitoring,
 * hysteresis, cooldown, and Page Visibility pausing.
 * Sets `data-quality` on <html> so CSS can degrade expensive blurs cleanly.
 */
export function useAdaptiveQuality(): QualityConfig {
  const [level, setLevel] = useState<QualityLevel>(() => detectInitialQuality());

  useEffect(() => {
    document.documentElement.dataset.quality = level;
  }, [level]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => {
      setLevel(mq.matches ? "REDUCED_MOTION" : detectInitialQuality());
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (level === "REDUCED_MOTION" || level === "LITE") return;
    // Never downgrade approved fine-pointer desktop unless severely bogged down
    let rafId = 0;
    let last = performance.now();
    let samples: number[] = [];
    let lastChangeAt = performance.now();
    let active = !document.hidden;

    const COOLDOWN_MS = 6000;
    const WINDOW_SIZE = 48;

    const tick = (now: number) => {
      if (!active) return;
      const dt = now - last;
      last = now;

      // Ignore isolated tab-switch pauses
      if (dt > 0 && dt < 250) {
        samples.push(dt);
        if (samples.length >= WINDOW_SIZE) {
          const avgDt = samples.reduce((a, b) => a + b, 0) / samples.length;
          const fps = 1000 / Math.max(1, avgDt);
          samples = [];

          if (now - lastChangeAt > COOLDOWN_MS) {
            if (level === "HIGH" && fps < 42) {
              lastChangeAt = now;
              setLevel("BALANCED");
              return;
            }
            if (level === "BALANCED" && fps < 28) {
              lastChangeAt = now;
              setLevel("LITE");
              return;
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      active = !document.hidden;
      samples = [];
      if (active) {
        last = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (active) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [level]);

  return getQualityConfig(level);
}
