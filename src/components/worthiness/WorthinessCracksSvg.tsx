/**
 * Branching electric-blue stone cracks radiating from beneath Mjölnir.
 * Uses GPU-friendly layered translucent strokes (no heavy SVG Gaussian blur).
 */
const CRACK_PATHS = [
  "M 400 72 L 352 94 L 298 86 L 236 118 L 166 132 L 96 158",
  "M 400 72 L 456 96 L 512 88 L 574 114 L 642 134 L 716 158",
  "M 352 94 L 324 128 L 284 156 L 242 184",
  "M 456 96 L 486 132 L 528 162 L 572 188",
  "M 400 72 L 386 116 L 412 152 L 392 192",
  "M 236 118 L 210 154 L 168 178",
  "M 574 114 L 604 150 L 648 174",
  "M 298 86 L 266 64 L 214 68",
  "M 512 88 L 548 64 L 598 70",
];

export function WorthinessCracksSvg({
  chargeProgress,
  loadProgress,
  launching,
}: {
  chargeProgress: number; // 0..1
  loadProgress: number; // 0..100
  launching: boolean;
}) {
  // Dormant cracks softly awaken from 25% load onward, then blaze during hold
  const idleBase = loadProgress < 25 ? 0 : Math.min(0.32, ((loadProgress - 25) / 75) * 0.32);
  const intensity = launching ? 1 : Math.min(1, idleBase + chargeProgress * 0.85);

  return (
    <div className="worthiness-cracks-wrap" aria-hidden="true">
      <svg viewBox="0 0 800 220" fill="none" className="h-full w-full select-none">
        {CRACK_PATHS.map((d, i) => {
          const branchDelay = (i / CRACK_PATHS.length) * 0.38;
          const activeFactor =
            launching
              ? 1
              : Math.min(1, Math.max(0, (intensity - branchDelay * 0.5) / 0.55));
          return (
            <g key={i} opacity={activeFactor}>
              <path
                d={d}
                stroke="#43BFFF"
                strokeWidth={5.5 + chargeProgress * 3}
                strokeOpacity={0.22 + chargeProgress * 0.24}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                stroke="#82E9FF"
                strokeWidth={1.8 + chargeProgress * 1.1}
                strokeOpacity={0.7 + chargeProgress * 0.3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                stroke="#F1FCFF"
                strokeWidth={0.9 + chargeProgress * 0.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
