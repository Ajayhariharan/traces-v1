import { Component, type ReactNode } from "react";

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully downgrade to 2.5D animated backdrop when WebGL context fails
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * 2.5D Parallax & Particle Canvas fallback used automatically when WebGL
 * is unavailable or context is lost (prevents crashes like "unable to create webgl context").
 */
export function FallbackParallaxBackdrop() {
  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: "var(--obsidian)" }}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-300"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 22% 24%, rgba(56,189,248,0.18), transparent 42%), radial-gradient(circle at 78% 20%, rgba(139,92,246,0.18), transparent 45%), radial-gradient(circle at 50% 72%, rgba(201,28,49,0.14), transparent 50%), radial-gradient(circle at 60% 45%, rgba(214,168,79,0.12), transparent 46%)",
        }}
      />
      <div className="hud-grid-bg absolute inset-0 opacity-45" />
      <div className="animate-spin-slow absolute top-1/2 left-1/2 h-[76vw] w-[76vw] max-h-[820px] max-w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#38BDF8]/18" />
      <div className="animate-spin-reverse absolute top-1/2 left-1/2 h-[54vw] w-[54vw] max-h-[600px] max-w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#D6A84F]/22" />
      <div className="animate-pulse-ring absolute top-1/2 left-1/2 h-[28vw] w-[28vw] max-h-[340px] max-w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#8B5CF6]/30 bg-[#38BDF8]/5 blur-[2px]" />
      <div className="hud-scanlines absolute inset-0 opacity-35" />
    </div>
  );
}
