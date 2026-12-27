import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ExternalLink, MapPin, Maximize2, Minimize2 } from "lucide-react";
import {
  CAMPUS_TOUR_EMBED_URL,
  OFFICIAL_TCE_TOUR_URL,
  TOUR_PROVIDER_NAME,
  TOUR_PROVIDER_URL,
} from "@/config/venueTourMapping";
import { visitData } from "@/data/visit";
import { BifrostTransition, type BifrostPhase } from "./bifrost/BifrostTransition";
import { HeimdallEye } from "./HeimdallEye";

type PortalPhase = "idle" | BifrostPhase | "exploring" | "returning";

/**
 * Prominent centered Heimdall's Vision portal for the 2-Day Schedule page.
 * Launches the 6-phase Bifrost lightning strike & volumetric tunnel into the full-viewport 360° tour.
 */
export function HeimdallHeroPortal() {
  const [phase, setPhase] = useState<PortalPhase>("idle");
  const [isViewerMounted, setIsViewerMounted] = useState(false);
  const [viewerLoaded, setViewerLoaded] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [pulseOrigin, setPulseOrigin] = useState<{ x: number; y: number } | null>(null);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const immersiveRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const returnToPage = useCallback(() => {
    clearTimers();
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setPhase("idle");
      setIsViewerMounted(false);
      setViewerLoaded(false);
      btnRef.current?.focus();
      return;
    }
    setPhase("returning");
    timersRef.current.push(
      window.setTimeout(() => {
        setPhase("idle");
        setIsViewerMounted(false);
        setViewerLoaded(false);
        btnRef.current?.focus();
      }, 650)
    );
  }, [clearTimers]);

  const launchVision = useCallback(() => {
    if (phase !== "idle") return;
    clearTimers();
    setViewerLoaded(false);
    setIsViewerMounted(true);

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setPhase("exploring");
      return;
    }

    const rect = btnRef.current?.getBoundingClientRect();
    setPulseOrigin(
      rect
        ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
        : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 }
    );

    setPhase("awakening");
    timersRef.current.push(
      window.setTimeout(() => setPhase("summoning"), 340),
      window.setTimeout(() => setPhase("lightning"), 1080),
      window.setTimeout(() => setPhase("bifrost"), 1540),
      window.setTimeout(() => setPhase("travelling"), 2080),
      window.setTimeout(() => setPhase("revealing"), 2880),
      window.setTimeout(() => setPhase("exploring"), 3360)
    );
  }, [phase, clearTimers]);

  const skipTransition = useCallback(() => {
    clearTimers();
    setPhase("exploring");
  }, [clearTimers]);

  useEffect(() => {
    const onFs = () => setIsNativeFullscreen(document.fullscreenElement === immersiveRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      document.body.style.overflow = "";
    };
  }, [clearTimers]);

  const toggleFullscreen = async () => {
    const el = immersiveRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) await document.exitFullscreen();
      else if (el.requestFullscreen) await el.requestFullscreen();
    } catch {
      // Safe fallback
    }
  };

  const isBifrostActive =
    phase === "awakening" ||
    phase === "summoning" ||
    phase === "lightning" ||
    phase === "bifrost" ||
    phase === "travelling" ||
    phase === "revealing";

  return (
    <>
      <section
        aria-label="Heimdall's Vision 360° Campus Tour"
        className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-8 text-center sm:py-10"
      >
        <button
          ref={btnRef}
          type="button"
          onClick={launchVision}
          data-guide="launch-vision"
          aria-label="Summon Heimdall's Vision — Explore TCE campus in 360 degrees"
          className="group relative flex cursor-pointer flex-col items-center gap-4 rounded-3xl px-8 py-7 transition-transform duration-200 hover:scale-[1.03] sm:px-14 sm:py-9"
          style={{
            background:
              "radial-gradient(ellipse at 50% 40%, rgba(20, 48, 44, 0.72) 0%, rgba(9, 17, 19, 0.88) 72%, rgba(6, 11, 13, 0.94) 100%)",
            border: "1.5px solid rgba(212, 176, 116, 0.45)",
            boxShadow:
              "0 24px 60px -12px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 240, 200, 0.22), 0 0 42px rgba(110, 231, 183, 0.12)",
          }}
        >
          <div className="transition-transform duration-300 group-hover:scale-110">
            <HeimdallEye size={92} />
          </div>

          <div className="space-y-1.5">
            <p className="font-mono-hud text-[11px] font-bold tracking-[0.26em] text-[#6EE7B7] uppercase">
              All-Seeing Portal · TCE Madurai
            </p>
            <h2
              style={{
                fontFamily: '"Cinzel Decorative", "Cinzel", Georgia, serif',
                backgroundImage:
                  "linear-gradient(180deg, #fff1ba 0%, #ffd166 55%, #b98b3d 100%)",
              }}
              className="bg-clip-text text-2xl font-black tracking-[0.12em] text-transparent uppercase sm:text-4xl"
            >
              Heimdall’s Vision
            </h2>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-[#CFD9D2] sm:text-sm">
              Summon the Bifrost to enter the full-viewport 360° campus tour.
            </p>
          </div>

          <span className="glow-btn-assemble mt-1 inline-flex h-11 items-center gap-2 rounded-lg px-7 font-display text-xs font-bold tracking-[0.16em] uppercase">
            <span>Enter 360° Vision</span>
          </span>
        </button>

    
      </section>

      {isViewerMounted && typeof document !== "undefined"
        ? createPortal(
            <div ref={immersiveRef} className="heimdall-immersive-view">
              <div className="heimdall-immersive-bar">
                <button
                  type="button"
                  onClick={returnToPage}
                  data-guide="return-vision"
                  className="hv-pill hv-pill--active cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Go Back</span>
                </button>

                <div className="hidden text-center sm:block">
                  <p className="hv-font-sub text-xs font-bold tracking-[0.18em] text-[#FFD166] uppercase">
                    Heimdall’s Vision
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={isNativeFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                    className="hv-pill cursor-pointer"
                  >
                    {isNativeFullscreen ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <a
                    href={OFFICIAL_TCE_TOUR_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hv-pill hv-pill--cyan"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="relative flex-1 min-h-0 w-full bg-[#060b0d]">
                {!viewerLoaded && phase === "exploring" ? (
                  <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4">
                    <span className="hv-font-mono rounded-full border border-[#FFD166]/40 bg-[#071011]/90 px-4 py-1 text-[10px] text-[#FFD166]">
                      Connecting to official TCE 360° campus tour…
                    </span>
                  </div>
                ) : null}

                <iframe
                  title="Thiagarajar College of Engineering 360° Campus Tour"
                  src={`${CAMPUS_TOUR_EMBED_URL}?mute=1&sound=off&audio=0`}
                  width="100%"
                  height="100%"
                  allow="fullscreen; gyroscope; accelerometer"
                  allowFullScreen
                  onLoad={() => setViewerLoaded(true)}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#FFD166]/15 bg-[#060b0d]/96 px-3 py-1 text-[10px] text-[#94A3B8]">
                <span>
                  Virtual tour provided by{" "}
                  <a
                    href={TOUR_PROVIDER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#FFD166] hover:underline"
                  >
                    {TOUR_PROVIDER_NAME}
                  </a>
                </span>
                <span className="hv-font-mono hidden sm:inline">
                  Drag to explore · Scroll to zoom
                </span>
              </div>
            </div>,
            document.body
          )
        : null}

      {isBifrostActive && typeof document !== "undefined"
        ? createPortal(
            <BifrostTransition
              phase={phase}
              origin={pulseOrigin}
              onSkip={skipTransition}
            />,
            document.body
          )
        : null}

      {phase === "returning" && typeof document !== "undefined"
        ? createPortal(
            <div aria-hidden="true" className="bifrost-return-overlay">
              <div className="bifrost-return-ring" />
            </div>,
            document.body
          )
        : null}
    </>
  );
}
