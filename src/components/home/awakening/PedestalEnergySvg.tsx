/**
 * SVG electrical crack lines & subtle engraved TRACES handprint glow on the pedestal.
 * Uses stroke-dashoffset animation controlled by the master GSAP timeline.
 */
export function PedestalEnergySvg({
  cracksRef,
  handprintRef,
}: {
  cracksRef: React.MutableRefObject<SVGPathElement[]>;
  handprintRef: React.MutableRefObject<SVGGElement | null>;
}) {
  const crackPaths = [
    "M 140 16 L 122 48 L 106 62 L 94 98 L 78 118",
    "M 140 16 L 160 44 L 182 68 L 194 102 L 210 124",
    "M 140 16 L 136 52 L 146 82 L 138 116",
    "M 106 62 L 72 78 L 54 96",
    "M 182 68 L 216 82 L 232 104",
  ];

  return (
    <svg
      viewBox="0 0 280 140"
      fill="none"
      aria-hidden="true"
      className="h-full w-full overflow-visible select-none"
    >
      <defs>
        <filter id="ped-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Branching electric cracks traveling down the carved stone */}
      <g filter="url(#ped-glow)">
        {crackPaths.map((d, i) => (
          <path
            key={i}
            ref={(el) => {
              if (el) cracksRef.current[i] = el;
            }}
            d={d}
            stroke={i % 2 === 0 ? "#7DEBFF" : "#00BFFF"}
            strokeWidth={i < 3 ? 2.4 : 1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>

      {/* Subtle engraved golden-cyan triangle & handprint emblem */}
      <g ref={handprintRef} filter="url(#ped-glow)" opacity={0}>
        <polygon
          points="140,38 164,80 116,80"
          fill="none"
          stroke="#FFD166"
          strokeWidth="2"
          strokeOpacity="0.9"
        />
        <path
          d="M 134 72 L 134 60 M 138 72 L 138 56 M 142 72 L 142 57 M 146 72 L 146 61 M 131 67 L 134 72 L 146 72"
          stroke="#7DEBFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
