interface OdinEyeIconProps {
  pupilOffset?: { x: number; y: number };
  bright?: boolean;
}

/**
 * Custom ornate SVG Eye of Odin symbol:
 * - Outer segmented ornamental rune ring
 * - Counter-rotating inner rune ring
 * - Golden glowing iris & dark obsidian core
 * - Subtle electric-blue Odinforce sparks
 */
export function OdinEyeIcon({ pupilOffset = { x: 0, y: 0 }, bright = false }: OdinEyeIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="h-[88%] w-[88%] select-none"
    >
      <defs>
        <radialGradient id="odin-iris-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#090611" />
          <stop offset="34%" stopColor="#090611" />
          <stop offset="48%" stopColor={bright ? "#FFF0A6" : "#FFD166"} />
          <stop offset="78%" stopColor="#A97826" />
          <stop offset="100%" stopColor="#281044" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="odin-gold-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0A6" />
          <stop offset="50%" stopColor="#FFD166" />
          <stop offset="100%" stopColor="#A97826" />
        </linearGradient>
      </defs>

      {/* Outer segmented ornamental ring (clockwise) */}
      <g className="odin-eye-outer-ring">
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="url(#odin-gold-stroke)"
          strokeWidth="1.4"
          strokeDasharray="10 6 4 6"
          strokeOpacity="0.88"
        />
        <circle cx="32" cy="3" r="1.6" fill="#56DDFF" />
        <circle cx="61" cy="32" r="1.4" fill="#FFD166" />
        <circle cx="32" cy="61" r="1.6" fill="#56DDFF" />
        <circle cx="3" cy="32" r="1.4" fill="#FFD166" />
      </g>

      {/* Inner rotating rune ring (counter-clockwise) */}
      <g className="odin-eye-inner-ring">
        <circle
          cx="32"
          cy="32"
          r="23"
          fill="none"
          stroke="#56DDFF"
          strokeWidth="0.9"
          strokeDasharray="2 5"
          strokeOpacity="0.7"
        />
      </g>

      {/* Almond-shaped ancient eye silhouette */}
      <path
        d="M 10 32 C 17 20, 47 20, 54 32 C 47 44, 17 44, 10 32 Z"
        fill="#120726"
        stroke="url(#odin-gold-stroke)"
        strokeWidth="1.8"
      />

      {/* Illuminated golden iris & cursor-tracking obsidian pupil */}
      <g transform={`translate(${pupilOffset.x.toFixed(1)}, ${pupilOffset.y.toFixed(1)})`}>
        <circle cx="32" cy="32" r="9.5" fill="url(#odin-iris-grad)" />
        <circle
          cx="32"
          cy="32"
          r="4.2"
          fill="#090611"
          stroke={bright ? "#FFF0A6" : "#FFD166"}
          strokeWidth="1"
        />
        <circle cx="30.2" cy="29.8" r="1.4" fill="#FFF0A6" opacity="0.9" />
      </g>

      {/* Subtle spark points flanking the eye corners */}
      <path d="M 14 26 L 16 28 M 50 26 L 48 28" stroke="#56DDFF" strokeWidth="1" opacity="0.75" />
    </svg>
  );
}
