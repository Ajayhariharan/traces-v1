import { StaticEffectsContext } from "@/lib/adaptiveQuality";
import { useContext, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { ThorCharacter } from "@/components/cursor/ThorCharacter";
import { BifrostTunnel } from "./BifrostTunnel";

export type BifrostPhase =
  | "awakening"
  | "summoning"
  | "lightning"
  | "bifrost"
  | "travelling"
  | "revealing";

interface BifrostTransitionProps {
  phase: BifrostPhase;
  origin: { x: number; y: number } | null;
  onSkip: () => void;
}

const PHASE_CAPTIONS: Record<BifrostPhase, string> = {
  awakening: "Heimdall’s Eye Awakens…",
  summoning: "Summoning the Bifrost…",
  lightning: "Odinforce Strike!",
  bifrost: "Bifrost Bridge Opened",
  travelling: "Travelling to TCE Madurai…",
  revealing: "Welcome to TCE",
};

export function BifrostTransition({ phase, origin, onSkip }: BifrostTransitionProps) {
  const showThor = phase === "summoning" || phase === "lightning" || phase === "bifrost";
  const showLightning = phase === "lightning" || phase === "bifrost";
  const showBeam = phase === "bifrost";
  const showTunnel = !useContext(StaticEffectsContext) &&
    (phase === "travelling" || phase === "revealing");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className="bifrost-stage"
      role="status"
      aria-live="polite"
      aria-label={PHASE_CAPTIONS[phase]}
      style={{
        opacity: phase === "revealing" ? 0 : 1,
        transition: "opacity 480ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Phase 1: Expanding golden pulse originating from Heimdall's Eye button */}
      {phase === "awakening" && origin ? (
        <div
          aria-hidden="true"
          style={{ left: `${origin.x}px`, top: `${origin.y}px` }}
          className="bifrost-pulse-origin"
        />
      ) : null}

      {/* Phase 2–4: Thor Summoning Scene + Golden Norse Seal */}
      {showThor ? (
        <div className="bifrost-thor-wrap">
          <div className="bifrost-seal" aria-hidden="true" />
          <div
            className="relative z-[2] h-[220px] w-[220px] -rotate-12 sm:h-[290px] sm:w-[290px]"
            style={{
              filter:
                "drop-shadow(0 0 28px rgba(0, 229, 255, 0.55)) drop-shadow(0 0 54px rgba(255, 209, 102, 0.35))",
            }}
          >
            <ThorCharacter />
          </div>
        </div>
      ) : null}

      {/* Phase 3: Electric Blue Lightning Strike */}
      {showLightning ? (
        <svg viewBox="0 0 240 520" aria-hidden="true" className="bifrost-bolt z-[3]">
          <path
            d="M 122 0 L 96 140 L 146 155 L 88 305 L 138 320 L 112 490"
            fill="none"
            stroke="#00E5FF"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.55"
          />
          <path
            d="M 122 0 L 96 140 L 146 155 L 88 305 L 138 320 L 112 490"
            fill="none"
            stroke="#F0FDFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 96 140 L 42 230 M 146 155 L 198 250 M 88 305 L 34 390"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      ) : null}

      {/* Phase 4: Massive Vertical Bifrost Energy Beam */}
      {showBeam ? <div aria-hidden="true" className="bifrost-beam z-[4]" /> : null}

      {/* Phase 5–6: Perspective Bifrost Energy Tunnel */}
      {showTunnel ? <BifrostTunnel /> : null}

      {/* Phase caption */}
      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[64] text-center sm:bottom-20">
        <p className="hv-font-sub text-sm font-bold tracking-[0.22em] text-[#FFD166] uppercase sm:text-base">
          {PHASE_CAPTIONS[phase]}
        </p>
      </div>

      {/* Subtle Skip Button */}
      <button
        type="button"
        onClick={onSkip}
        className="hv-pill fixed right-4 bottom-4 z-[65] cursor-pointer px-4 py-2 text-[#FFD166] sm:right-7 sm:bottom-7"
        style={{
          borderColor: "rgba(255, 209, 102, 0.5)",
          background: "rgba(7, 3, 17, 0.72)",
        }}
      >
        <span>Skip</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
