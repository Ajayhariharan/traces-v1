import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { ReactorScene } from "@/scenes/Reactor";
import { detectWebGLSupport, WebGLErrorBoundary } from "./WebGLErrorBoundary";

function CssReactorFallback({ charge }: { charge: number }) {
  return (
    <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
      <div className="animate-spin-slow absolute inset-0 rounded-full border-2 border-[#38BDF8]/50 border-t-[#D6A84F]" />
      <div className="animate-spin-reverse absolute inset-5 rounded-full border-2 border-dashed border-[#8B5CF6]/65" />
      <div
        className="glow-ring-blue flex h-28 w-28 items-center justify-center rounded-full border border-[#38BDF8] bg-[#38BDF8]/15"
        style={{ transform: `scale(${0.86 + (charge / 100) * 0.2})` }}
      >
        <span className="font-display text-2xl font-black text-white">{Math.round(charge)}%</span>
      </div>
    </div>
  );
}

export function Loader({ onComplete }: { onComplete: () => void }) {
  const [charge, setCharge] = useState(0);
  const [phase, setPhase] = useState<"charging" | "reveal" | "done">("charging");
  const [hasWebGL, setHasWebGL] = useState(false);

  useEffect(() => {
    setHasWebGL(detectWebGLSupport());
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onComplete();
      return;
    }

    const durationMs = 2100;
    const started = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2.2);
      setCharge(eased * 100);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setPhase("reveal");
        window.setTimeout(() => {
          setPhase("done");
          window.setTimeout(onComplete, 480);
        }, 720);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Initializing TRACES’27 energy reactor"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#080B12] transition-opacity duration-500 ${
        phase === "done" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.18), rgba(139,92,246,0.08) 38%, transparent 66%)",
        }}
      />
      <div className="hud-grid-bg absolute inset-0 opacity-30" />

      <div className="relative z-10 flex w-full flex-col items-center px-6 text-center">
        <p className="font-mono-hud text-xs font-bold tracking-[0.35em] text-[#38BDF8] uppercase">
          {phase === "reveal" ? "Reactor Online · Cleared for Launch" : "Arc Core Initialization"}
        </p>

        <div className="relative my-4 h-64 w-64 sm:h-80 sm:w-80">
          {hasWebGL ? (
            <WebGLErrorBoundary fallback={<CssReactorFallback charge={charge} />}>
              <Canvas camera={{ position: [0, 0, 5.4], fov: 46 }} dpr={[1, 1.5]}>
                <ReactorScene charge={charge} />
              </Canvas>
            </WebGLErrorBoundary>
          ) : (
            <CssReactorFallback charge={charge} />
          )}

          <div
            className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-500 ${
              phase === "reveal" ? "scale-105 opacity-100" : "scale-95 opacity-95"
            }`}
          >
            {phase === "reveal" ? (
              <img
                src={siteConfig.logos.traces}
                alt={BRAND.name}
                className="h-14 w-auto drop-shadow-[0_0_24px_rgba(214,168,79,0.75)] sm:h-16"
              />
            ) : (
              <span className="font-display text-3xl font-black tracking-wider text-white drop-shadow-[0_0_18px_rgba(56,189,248,0.8)]">
                {Math.round(charge)}%
              </span>
            )}
          </div>
        </div>

        <h1 className="font-display text-2xl font-black tracking-[0.2em] text-white sm:text-4xl">
          <span className="text-hero-gradient">{BRAND.name}</span>
        </h1>
        <p className="mt-2 font-mono-hud text-xs tracking-[0.22em] text-[#D6A84F] uppercase">
          {siteConfig.collegeShort} · {siteConfig.presentedBy}
        </p>

        {/* Energy Charge Bar */}
        <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-white/10 sm:w-80">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${Math.min(100, charge)}%`,
              background: "linear-gradient(90deg, #C91C31 0%, #D6A84F 45%, #38BDF8 100%)",
              boxShadow: "0 0 18px rgba(56,189,248,0.75)",
            }}
          />
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="mt-6 rounded-full border border-white/20 bg-white/5 px-5 py-1.5 font-mono-hud text-[11px] font-bold tracking-[0.2em] text-[#CBD5E1] uppercase transition hover:border-[#38BDF8] hover:text-white"
        >
          Skip Intro →
        </button>
      </div>
    </div>
  );
}
