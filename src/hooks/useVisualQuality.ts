import { useEffect, useState } from "react";
import { visualConfig } from "@/config/visual";

export type QualityTier = "high" | "medium" | "low";

export interface VisualQualityProfile {
  tier: QualityTier;
  particleCount: number;
  streamSegments: number;
  streamRadialSegments: number;
  dprCap: number;
  enableBloomApprox: boolean;
  webglAvailable: boolean;
}

function detectWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function detectInitialTier(): QualityTier {
  if (typeof window === "undefined") return "medium";
  const width = window.innerWidth;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const isMobile = width < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile || memory <= 3 || cores <= 4) {
    return "low";
  }
  if (width >= 1440 && memory >= 8 && cores >= 8) {
    return "high";
  }
  return "medium";
}

const PROFILES: Record<QualityTier, Omit<VisualQualityProfile, "webglAvailable">> = {
  high: {
    tier: "high",
    particleCount: 18000,
    streamSegments: 140,
    streamRadialSegments: 10,
    dprCap: 1.75,
    enableBloomApprox: true,
  },
  medium: {
    tier: "medium",
    particleCount: 8000,
    streamSegments: 100,
    streamRadialSegments: 8,
    dprCap: 1.5,
    enableBloomApprox: true,
  },
  low: {
    tier: "low",
    particleCount: 1500,
    streamSegments: 64,
    streamRadialSegments: 6,
    dprCap: 1.0,
    enableBloomApprox: false,
  },
};

export function useVisualQuality(): VisualQualityProfile {
  const [webglAvailable] = useState<boolean>(() => detectWebGL());
  const [tier, setTier] = useState<QualityTier>(() =>
    visualConfig.adaptiveQuality ? detectInitialTier() : "medium"
  );

  useEffect(() => {
    if (!visualConfig.adaptiveQuality) return;
    const onResize = () => {
      const next = detectInitialTier();
      setTier((prev) => (prev === "low" && next !== "low" ? prev : next));
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!visualConfig.adaptiveQuality || !webglAvailable || tier === "low") return;
    let rafId = 0;
    let last = performance.now();
    let sampleSum = 0;
    let sampleCount = 0;
    let cancelled = false;

    const monitor = (now: number) => {
      if (cancelled) return;
      if (!document.hidden) {
        const dt = now - last;
        if (dt > 0 && dt < 250) {
          sampleSum += dt;
          sampleCount += 1;
          if (sampleCount >= 90) {
            const avgFps = 1000 / (sampleSum / sampleCount);
            sampleSum = 0;
            sampleCount = 0;
            if (avgFps < 36) {
              setTier((prev) => (prev === "high" ? "medium" : "low"));
              return;
            }
          }
        }
      }
      last = now;
      rafId = window.requestAnimationFrame(monitor);
    };

    rafId = window.requestAnimationFrame(monitor);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [webglAvailable, tier]);

  return {
    ...PROFILES[tier],
    webglAvailable,
  };
}
