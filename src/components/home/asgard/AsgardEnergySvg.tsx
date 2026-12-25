/**
 * Architectural golden energy streams for THE ASCENSION OF ASGARD.
 * Coordinates are mapped strictly to /brand/tce-admin/TCE-Admin.webp (1672 × 941).
 *
 * Measured anchors from TCE-Blueprint.svg:
 * - Left terrace edge:  (0, 510)    -> (635, 510)
 * - Right terrace edge: (1672, 510) -> (1037, 510)
 * - Tower left climb:   (635, 510) -> (635, 469) -> (602, 404) -> (639, 404) -> (639, 382)
 *                       -> (705, 382) -> (696, 341) -> (729, 322) -> (729, 310) -> (743, 302)
 *                       Q (764, 236) (821, 228) -> (836, 188)
 * - Finial tip:         (836, 188)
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

const TERRACE_LEFT_D = "M 18 510 L 210 510 L 420 510 L 560 510 L 635 510";
const TERRACE_RIGHT_D = "M 1654 510 L 1462 510 L 1252 510 L 1112 510 L 1037 510";
const TERRACE_LEFT_SPARK_D =
  "M 110 510 L 154 499 L 208 510 L 285 501 L 348 510 L 455 498 L 518 510 L 594 500 L 635 510";
const TERRACE_RIGHT_SPARK_D =
  "M 1562 510 L 1518 499 L 1464 510 L 1387 501 L 1324 510 L 1217 498 L 1154 510 L 1078 500 L 1037 510";

const CLIMB_LEFT_D =
  "M 635 510 L 635 469 L 602 404 L 639 404 L 639 382 L 705 382 L 696 341 L 729 322 L 729 310 L 743 302 Q 764 236 821 228 L 836 188";
const CLIMB_RIGHT_D =
  "M 1037 510 L 1037 469 L 1070 404 L 1033 404 L 1033 382 L 967 382 L 976 341 L 943 322 L 943 310 L 929 302 Q 908 236 851 228 L 836 188";
const CLIMB_LEFT_SPARK_D =
  "M 635 496 L 620 456 L 606 404 L 648 390 L 702 374 L 700 338 L 732 308 Q 768 242 822 224 L 836 188";
const CLIMB_RIGHT_SPARK_D =
  "M 1037 496 L 1052 456 L 1066 404 L 1024 390 L 970 374 L 972 338 L 940 308 Q 904 242 850 224 L 836 188";

const DOME_RIM_D =
  "M 743 302 Q 764 236 821 228 L 836 188 L 851 228 Q 908 236 929 302";

export function AsgardEnergySvg({
  refsObj,
}: {
  refsObj: React.MutableRefObject<AsgardEnergyRefs>;
}) {
  return (
    <svg
      viewBox="0 0 1672 941"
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

      {/* Subtle dome rim illumination during Phase 03–05 (GPU-friendly layered strokes) */}
      <g ref={(el) => { refsObj.current.domeGlow = el; }} opacity={0}>
        <path
          d={DOME_RIM_D}
          stroke="#D6A447"
          strokeWidth="16"
          strokeOpacity="0.16"
          strokeLinecap="round"
        />
        <path
          d={DOME_RIM_D}
          stroke="#F4D17A"
          strokeWidth="7"
          strokeOpacity="0.32"
          strokeLinecap="round"
        />
        <path
          d={DOME_RIM_D}
          stroke="#FFF0BC"
          strokeWidth="2"
          strokeOpacity="0.82"
          strokeLinecap="round"
        />
      </g>

      {/* Phase 01: Left Terrace Energy Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[0] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#D6A447"
          strokeWidth="14"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[1] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#F4D17A"
          strokeWidth="3.6"
          strokeOpacity="0.85"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[2] = el; }}
          d={TERRACE_LEFT_D}
          stroke="#FFF9E8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceLeft[3] = el; }}
          d={TERRACE_LEFT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.1"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
      </g>

      {/* Phase 01: Right Terrace Energy Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[0] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#D6A447"
          strokeWidth="14"
          strokeOpacity="0.22"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[1] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#F4D17A"
          strokeWidth="3.6"
          strokeOpacity="0.85"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[2] = el; }}
          d={TERRACE_RIGHT_D}
          stroke="#FFF9E8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.terraceRight[3] = el; }}
          d={TERRACE_RIGHT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.1"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
      </g>

      {/* Phase 03: Left Tower & Dome Convergence Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[0] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#D6A447"
          strokeWidth="16"
          strokeOpacity="0.24"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[1] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#F4D17A"
          strokeWidth="3.6"
          strokeOpacity="0.88"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[2] = el; }}
          d={CLIMB_LEFT_D}
          stroke="#FFF9E8"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbLeft[3] = el; }}
          d={CLIMB_LEFT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.2"
          strokeOpacity="0.76"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Phase 03: Right Tower & Dome Convergence Stream */}
      <g>
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[0] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#D6A447"
          strokeWidth="16"
          strokeOpacity="0.24"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[1] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#F4D17A"
          strokeWidth="3.6"
          strokeOpacity="0.88"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[2] = el; }}
          d={CLIMB_RIGHT_D}
          stroke="#FFF9E8"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={(el) => { if (el) refsObj.current.climbRight[3] = el; }}
          d={CLIMB_RIGHT_SPARK_D}
          stroke="#87E7FF"
          strokeWidth="1.2"
          strokeOpacity="0.76"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Phase 04: Restrained vertical Odinforce energy beam soaring above dome tip */}
      <g
        ref={(el) => { refsObj.current.beam = el; }}
        opacity={0}
        style={{ transformOrigin: "836px 188px" }}
      >
        <rect x="804" y="-80" width="64" height="268" fill="url(#asgard-beam-grad)" opacity="0.55" />
        <rect x="830" y="-80" width="12" height="268" fill="url(#asgard-beam-grad)" />
        <rect x="834.5" y="-80" width="3" height="268" fill="#FFFDF5" opacity="0.92" />
      </g>

      {/* Phase 04: Restrained radial shockwave centered on finial tip (836, 188) */}
      <circle
        ref={(el) => { refsObj.current.shock = el; }}
        cx="836"
        cy="188"
        r="14"
        fill="none"
        stroke="#FFF0BC"
        strokeWidth="2.5"
        opacity={0}
        style={{ transformOrigin: "836px 188px" }}
      />

      {/* Phase 03–04: Concentrated golden energy sphere at exact finial tip (836, 188) */}
      <g
        ref={(el) => { refsObj.current.sphere = el; }}
        opacity={0}
        style={{ transformOrigin: "836px 188px" }}
      >
        <circle cx="836" cy="188" r="58" fill="url(#asgard-sphere-grad)" />
        <circle cx="836" cy="188" r="10" fill="#FFFDF5" />
        <path
          d="M 798 188 A 38 14 0 0 1 874 188"
          stroke="#FFF0BC"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <path
          d="M 810 174 L 822 184 M 862 174 L 850 184 M 836 150 L 836 166"
          stroke="#87E7FF"
          strokeWidth="1"
          strokeOpacity="0.7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
