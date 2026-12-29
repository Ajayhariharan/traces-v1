import { ChevronDown } from "lucide-react";
import { clamp, smoothstep } from "./engine/seededNoise";

/**
 * SCENE SEVEN & EIGHT — THE REALITY REVEAL (02-portrait-layout.png)
 * Transitions from the illustrated mutual forearm grip into the REAL ORIGINAL
 * photographs of Ajay (left, blue storm) & Gokul (right, golden sunset).
 *
 * Uses live HTML typography, exact centered Unicode × (U+00D7), and separate
 * responsive desktop & mobile diagonal compositions.
 */
export function RealityRevealOverlay({
  progress,
  ambientTime = 0,
  onScrollToRoster,
}: {
  progress: number;
  ambientTime?: number;
  onScrollToRoster?: () => void;
}) {
  const reveal = smoothstep(0.84, 0.915, progress);
  if (reveal <= 0.005) return null;

  const headingAlpha = smoothstep(0.87, 0.915, progress);
  const namesAlpha = smoothstep(0.895, 0.935, progress);
  const taglineAlpha = smoothstep(0.92, 0.955, progress);
  const fractureGlow = 0.78 + 0.22 * Math.sin(ambientTime * 4.6);

  return (
    <div
      className="cel-reveal pointer-events-none absolute inset-0 z-[26] overflow-hidden"
      style={{ opacity: clamp(reveal) }}
      aria-hidden={reveal < 0.2}
    >
      {/* Split dual-world atmospheric storm/sunset mountain backdrop */}
      <img
        src="/assets/creators/arena-backdrop.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-90"
      />

      {/* Atmospheric mood grading: cool storm blue left, warm sunset gold right, dark bottom blend */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 52% 65% at 22% 40%, rgba(0, 120, 255, 0.22) 0%, transparent 70%), radial-gradient(ellipse 52% 65% at 78% 40%, rgba(255, 148, 28, 0.24) 0%, transparent 70%), linear-gradient(180deg, rgba(4, 8, 14, 0.45) 0%, rgba(4, 8, 14, 0.12) 42%, rgba(6, 11, 13, 0.94) 94%, #060b0d 100%)",
        }}
      />

      {/* ============ DESKTOP COMPOSITION (>= 768px) ============ */}
      <div className="hidden h-full w-full flex-col items-center justify-between pt-[max(5.5rem,11vh)] pb-8 md:flex">
        {/* Heading */}
        <div
          className="relative z-20 flex items-center gap-4 px-6 text-center"
          style={{
            opacity: headingAlpha,
            transform: `translateY(${(1 - headingAlpha) * 14}px)`,
          }}
        >
          <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E5C168]/80" aria-hidden="true" />
          <p className="font-display text-sm font-bold tracking-[0.34em] text-[#F5E7C1] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] lg:text-lg">
            The Mortals Behind the Myth
          </p>
          <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#E5C168]/80" aria-hidden="true" />
        </div>

        {/* Center vertical jagged lightning fracture between the two worlds */}
        <svg
          viewBox="0 0 120 800"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 h-full w-28 -translate-x-1/2"
          style={{ opacity: reveal * fractureGlow }}
        >
          <defs>
            <linearGradient id="fracGradD" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE17D" />
              <stop offset="48%" stopColor="#FFF8E1" />
              <stop offset="100%" stopColor="#61E7FF" />
            </linearGradient>
            <filter id="fracGlowD" x="-100%" y="-20%" width="300%" height="140%">
              <feGaussianBlur stdDeviation="7" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M74 0 L62 120 L78 210 L50 325 L68 415 L44 520 L64 620 L48 725 L56 800"
            fill="none"
            stroke="#FF9D1A"
            strokeWidth="7"
            strokeOpacity="0.45"
            filter="url(#fracGlowD)"
          />
          <path
            d="M74 0 L62 120 L78 210 L50 325 L68 415 L44 520 L64 620 L48 725 L56 800"
            fill="none"
            stroke="url(#fracGradD)"
            strokeWidth="2.4"
          />
        </svg>

        {/* Real original portraits (matched head size, soft lower-torso mask) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[80%] w-full items-end justify-center gap-[3vw] px-[6vw]">
          <div
            className="relative flex h-full w-[38%] max-w-[460px] items-end justify-center"
            style={{
              opacity: reveal,
              transform: `translateX(${(1 - reveal) * -28}px)`,
            }}
          >
            <img
              src="/assets/team-convergence-v3/portraits/ajay-portrait.webp"
              alt="Ajay — TRACES'27 Creator"
              draggable={false}
              className="cel-portrait-mask h-[96%] w-auto object-contain object-bottom drop-shadow-[0_0_32px_rgba(0,175,255,0.28)]"
            />
          </div>
          <div
            className="relative flex h-full w-[38%] max-w-[460px] items-end justify-center"
            style={{
              opacity: reveal,
              transform: `translateX(${(1 - reveal) * 28}px)`,
            }}
          >
            <img
              src="/assets/team-convergence-v3/portraits/gokul-portrait.webp"
              alt="Gokul — TRACES'27 Creator"
              draggable={false}
              className="cel-portrait-mask h-[96%] w-auto object-contain object-bottom drop-shadow-[0_0_32px_rgba(255,170,32,0.28)]"
            />
          </div>
        </div>

        {/* Bottom Typography Lockup — True 3-Column Grid with exact centered × (U+00D7) */}
        <div className="relative z-20 flex w-full flex-col items-center">
          <div
            className="cel-title-grid"
            style={{
              opacity: namesAlpha,
              transform: `translateY(${(1 - namesAlpha) * 18}px)`,
            }}
          >
            <div className="justify-self-end text-right">
              <span className="cel-name-ajay">AJAY</span>
            </div>
            <div className="justify-self-center">
              <span className="cel-name-cross" aria-hidden="true">
                ×
              </span>
            </div>
            <div className="justify-self-start text-left">
              <span className="cel-name-gokul">GOKUL</span>
            </div>
          </div>

          <div
            className="mt-3 flex flex-col items-center gap-1.5 text-center"
            style={{ opacity: taglineAlpha }}
          >
            <p className="font-display text-xs tracking-[0.22em] text-[#EDE3CA]/90 sm:text-sm">
              Two minds. One vision. TRACES’27.
            </p>
            <button
              type="button"
              onClick={onScrollToRoster}
              className="pointer-events-auto cursor-pointer p-1 text-[#FFD47A] transition hover:translate-y-0.5"
              aria-label="Scroll to Team Roster"
            >
              <ChevronDown className="h-5 w-5 animate-bounce" />
            </button>
          </div>
        </div>
      </div>

      {/* ============ MOBILE PORTRAIT COMPOSITION (< 768px) — exact 02-portrait-layout.png ============ */}
      <div className="relative flex h-full w-full flex-col justify-between px-4 pt-[max(4.5rem,env(safe-area-inset-top))] pb-[max(4.75rem,env(safe-area-inset-bottom))] md:hidden">
        {/* Heading */}
        <div
          className="relative z-20 text-center"
          style={{ opacity: headingAlpha }}
        >
          <p className="font-display text-[11px] font-bold tracking-[0.26em] text-[#F5E7C1] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            — The Mortals Behind —
            <br />
            The Myth
          </p>
        </div>

        {/* Diagonal glowing lightning fracture + center × */}
        <svg
          viewBox="0 0 390 844"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          style={{ opacity: reveal * fractureGlow }}
        >
          <defs>
            <linearGradient id="fracGradM" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE17D" />
              <stop offset="50%" stopColor="#FFF8E1" />
              <stop offset="100%" stopColor="#FF9D1A" />
            </linearGradient>
          </defs>
          <path
            d="M390 292 L310 340 L265 378 L195 422 L138 470 L72 522 L0 572"
            fill="none"
            stroke="#FF9D1A"
            strokeWidth="8"
            strokeOpacity="0.45"
          />
          <path
            d="M390 292 L310 340 L265 378 L195 422 L138 470 L72 522 L0 572"
            fill="none"
            stroke="url(#fracGradM)"
            strokeWidth="2.5"
          />
        </svg>

        {/* Ajay upper-left, AJAY text upper-right */}
        <div
          className="relative z-10 flex h-[40%] w-full items-center justify-between"
          style={{ opacity: reveal }}
        >
          <img
            src="/assets/team-convergence-v3/portraits/ajay-portrait.webp"
            alt="Ajay — TRACES'27 Creator"
            draggable={false}
            className="cel-portrait-mask h-full w-[58%] object-contain object-bottom"
          />
          <div className="w-[42%] pr-1 text-right" style={{ opacity: namesAlpha }}>
            <span className="cel-name-ajay-mob">AJAY</span>
          </div>
        </div>

        {/* Centered glowing golden × on the diagonal fracture */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ opacity: namesAlpha }}
        >
          <span className="cel-name-cross text-3xl" aria-hidden="true">
            ×
          </span>
        </div>

        {/* Gokul lower-right, GOKUL text lower-left */}
        <div
          className="relative z-10 flex h-[40%] w-full items-center justify-between"
          style={{ opacity: reveal }}
        >
          <div className="w-[42%] pl-1 text-left" style={{ opacity: namesAlpha }}>
            <span className="cel-name-gokul-mob">GOKUL</span>
          </div>
          <img
            src="/assets/team-convergence-v3/portraits/gokul-portrait.webp"
            alt="Gokul — TRACES'27 Creator"
            draggable={false}
            className="cel-portrait-mask h-full w-[58%] object-contain object-bottom"
          />
        </div>
      </div>
    </div>
  );
}
