/**
 * Architectural golden energy streams for THE ASCENSION OF ASGARD.
 * Coordinates are mapped strictly to /brand/tce-mythic-building.jpg (16:9, viewBox 0 0 1600 900).
 *
 * Measured anchors:
 * - Left terrace edge:  (0, 382)   -> (612, 382)
 * - Right terrace edge: (1600, 382)-> (988, 382)
 * - Tower left wall:    (612, 382) -> (612, 290) -> cornice (588, 278) -> deck (684, 260) -> drum (676, 192)
 * - Tower right wall:   (988, 382) -> (988, 290) -> cornice (1012, 278) -> deck (916, 260) -> drum (924, 192)
 * - Dome curve:         left Q 696 112 800 84, right Q 904 112 800 84
 * - Finial tip:         (800, 48)
 */
export interface AsgardEnergyRefs {
  terraceLeft: SVGPathElement[];
  terraceRight: SVGPathElement[];
  climbLeft: SVGPathElement[];
  climbRight: SVGPathElement[];
  domeGlow: SVGGElement | null;
  sphere: SVGGElement | null;
  beam: SVGGElement | null;
  shock: SVGCircleElement | null;
}

const TERRACE_LEFT_D = "M 18 382 L 190 382 L 380 382 L 540 382 L 612 382";
const TERRACE_RIGHT_D = "M 1582 382 L 1410 382 L 1220 382 L 1060 382 L 988 382";
const TERRACE_LEFT_SPARK_D =
  "M 110 382 L 148 371 L 196 382 L 265 374 L 318 382 L 430 370 L 492 382 L 575 372 L 612 382";
const TERRACE_RIGHT_SPARK_D =
  "M 1490 382 L 1452 371 L 1404 382 L 1335 374 L 1282 382 L 1170 370 L 1108 382 L 1025 372 L 988 382";

const CLIMB_LEFT_D =
  "M 612 382 L 612 292 L 588 278 L 620 262 L 684 260 L 684 202 L 672 190 Q 700 112 800 84 L 800 48";
const CLIMB_RIGHT_D =
  "M 988 382 L 988 292 L 1012 278 L 980 262 L 916 260 L 916 202 L 928 190 Q 900 112 800 84 L 800 48";
const CLIMB_LEFT_SPARK_D =
  "M 612 365 L 600 330 L 612 296 L 594 275 L 642 260 L 676 238 L 682 196 Q 718 128 800 84 L 800 48";
const CLIMB_RIGHT_SPARK_D =
  "M 988 365 L 1000 330 L 988 296 L 1006 275 L 958 260 L 924 238 L 918 196 Q 882 128 800 84 L 800 48";

export function AsgardEnergySvg({
  refsObj,
}: {
  refsObj: React.MutableRefObject<AsgardEnergyRefs>;
}) {
  return (
    <svg
      viewBox="0 0 1600 900"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[15] h-full w-full overflow-visible select-none"
    >
      <defs>
        <filter id="asgard-glow-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" result="b1" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="asgard-glow-tight" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="asgard-sphere-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="1" />
          <stop offset="22%" stopColor="#FFF0BC" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#F4D17A" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#D6A447" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="asgard-beam-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFF9E8" stopOpacity="0.95" />
          <stop offset="30%" stopColor="#F4D17A" stopOpacity="0.72" />
          <stop offset="75%" stopColor="#D6A447" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F4D17A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle dome rim illumination during Phase 03–05 */}
      <g ref={(el) => { refsObj.current.domeGlow = el; }} opacity={0}>
        <path
          d="M 676 190 Q 702 112 800 84 Q 898 112 924 190"
          stroke="#F4D17A"
          strokeWidth="12"
          strokeOpacity="0.28"
          strokeLinecap="round"
          filter="url(#asgard-glow-soft)"
        />
        <path
          d="M 676 190 Q 702 112 800 84 Q 898 112 924 190"
          stroke="#FFF0BC"
          strokeWidth="2"
          strokeOpacity="0.78"
          strokeLinecap="round"
        />
      </g>

      {/* Phase 01: Left Terrace Energy Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[0] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#D6A447"
          strokeWidth="12"
          strokeOpacity="0.42"
          strokeLinecap="round"
          filter="url(#asgard-glow-soft)"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[1] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#F4D17A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[2] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#FFF9E8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[3] = el; }}
          d={TERRACE_LEFT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1"
          strokeOpacity="0.75"
          strokeLinecap="round"
          filter="url(#asgard-glow-tight)"
        />
      </g>

      {/* Phase 01: Right Terrace Energy Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[0] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#D6A447"
          strokeWidth="12"
          strokeOpacity="0.42"
          strokeLinecap="round"
          filter="url(#asgard-glow-soft)"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[1] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#F4D17A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[2] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#FFF9E8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[3] = el; }}
          d={TERRACE_RIGHT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1"
          strokeOpacity="0.75"
          strokeLinecap="round"
          filter="url(#asgard-glow-tight)"
        />
      </g>

      {/* Phase 03: Left Tower & Dome Convergence Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[0] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#D6A447"
          strokeWidth="14"
          strokeOpacity="0.46"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#asgard-glow-soft)"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[1] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#F4D17A"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[2] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#FFF9E8"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[3] = el; }}
          d={CLIMB_LEFT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.1"
          strokeOpacity="0.78"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#asgard-glow-tight)"
        />
      </g>

      {/* Phase 03: Right Tower & Dome Convergence Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[0] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#D6A447"
          strokeWidth="14"
          strokeOpacity="0.46"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#asgard-glow-soft)"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[1] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#F4D17A"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[2] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#FFF9E8"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[3] = el; }}
          d={CLIMB_RIGHT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.1"
          strokeOpacity="0.78"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#asgard-glow-tight)"
        />
      </g>

      {/* Phase 04: Restrained vertical Odinforce energy beam soaring above dome tip */}
      <g
        ref={(el) => { refsObj.current.beam = el; }}
        opacity={0}
        style={{ transformOrigin: "800px 48px" }}
      >
        <rect
          x="774"
          y="-220"
          width="52"
          height="268"
          fill="url(#asgard-beam-grad)"
          filter="url(#asgard-glow-soft)"
        />
        <rect
          x="796"
          y="-220"
          width="8"
          height="268"
          fill="url(#asgard-beam-grad)"
        />
        <rect x="798.5" y="-220" width="3" height="268" fill="#FFFDF5" opacity="0.9" />
      </g>

      {/* Phase 04: Restrained radial shockwave centered on finial tip (800, 48) */}
      <circle
        ref={(el) => { refsObj.current.shock = el; }}
        cx="800"
        cy="48"
        r="14"
        fill="none"
        stroke="#FFF0BC"
        strokeWidth="2.5"
        opacity={0}
        filter="url(#asgard-glow-tight)"
        style={{ transformOrigin: "800px 48px" }}
      />

      {/* Phase 03–04: Concentrated golden energy sphere at exact finial tip (800, 48) */}
      <g
        ref={(el) => { refsObj.current.sphere = el; }}
        opacity={0}
        style={{ transformOrigin: "800px 48px" }}
      >
        <circle cx="800" cy="48" r="56" fill="url(#asgard-sphere-grad)" />
        <circle cx="800" cy="48" r="10" fill="#FFFDF5" filter="url(#asgard-glow-tight)" />
        <path
          d="M 762 48 A 38 14 0 0 1 838 48"
          stroke="#FFF0BC"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <path
          d="M 774 34 L 786 44 M 826 34 L 814 44 M 800 10 L 800 26"
          stroke="#87E7FF"
          strokeWidth="1"
          strokeOpacity="0.7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
