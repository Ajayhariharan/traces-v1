/**
 * Architectural Elevation Blueprint SVG from the approved TCE-Blueprint.svg
 * matching /brand/tce-admin/TCE-Admin.webp (1672 × 941 px).
 *
 * The original <use href="#side"> mirror is expanded into explicit mirrored
 * geometry so GSAP strokeDasharray/strokeDashoffset animates every path, rect,
 * and circle cleanly inside the 6 existing TceBlueprintRefs buckets.
 *
 * Measured anchors (viewBox 0 0 1672 941):
 * - Central vertical axis:  x = 836
 * - Dome finial tip:        y = 188
 * - Dome base / cornice:    y = 381
 * - Central tower roof:     y = 404
 * - Side wing terrace:      y = 510
 * - Entrance canopy:        y = 726..743
 * - Ground plinth / steps:  y = 866..882
 */
export interface TceBlueprintRefs {
  guidelines: SVGGeometryElement[];
  foundation: SVGGeometryElement[];
  leftWing: SVGGeometryElement[];
  rightWing: SVGGeometryElement[];
  centralTower: SVGGeometryElement[];
  dome: SVGGeometryElement[];
}

const WING_BAYS = [
  { colX: -2, capX: -4, winX: 48 },
  { colX: 78, capX: 76, winX: 127.35 },
  { colX: 158, capX: 156, winX: 206.7 },
  { colX: 238, capX: 236, winX: 286.05 },
  { colX: 318, capX: 316, winX: 365.4 },
  { colX: 398, capX: 396, winX: 444.75 },
  { colX: 478, capX: 476, winX: 524.1 },
  { colX: 558, capX: 556, winX: 603.45 },
];

const TOWER_JALI_RECTS = [
  { x: 673, y: 387, w: 26, h: 13 },
  { x: 733, y: 384, w: 19, h: 13 },
  { x: 672, y: 428, w: 21, h: 62 },
  { x: 732, y: 424, w: 17, h: 61 },
  { x: 672, y: 528, w: 21, h: 72 },
  { x: 732, y: 524, w: 17, h: 73 },
  { x: 672, y: 640, w: 21, h: 72 },
  { x: 732, y: 636, w: 17, h: 73 },
  { x: 672, y: 751, w: 21, h: 72 },
  { x: 732, y: 747, w: 17, h: 73 },
];

const ENTRANCE_PILLAR_XS = [
  { shaft: 757, cap: 755 },
  { shaft: 780, cap: 778 },
];

const STEPS = [
  { x: 752, y: 844, w: 168 },
  { x: 749, y: 849, w: 174 },
  { x: 746, y: 854, w: 180 },
  { x: 743, y: 859, w: 186 },
  { x: 740, y: 864, w: 192 },
  { x: 737, y: 869, w: 198 },
  { x: 734, y: 874, w: 204 },
];

function WingHalf({
  prefix,
  push,
}: {
  prefix: string;
  push: (el: SVGGeometryElement | null) => void;
}) {
  return (
    <g>
      {/* Horizontal slab & parapet lines */}
      <path ref={push} d="M0 510H635" className="forging-line-accent" />
      <path ref={push} d="M0 514H635" className="forging-line-secondary" />
      <path ref={push} d="M0 533H635" className="forging-line-primary" />
      <path ref={push} d="M0 537H635" className="forging-line-secondary" />
      <path ref={push} d="M0 548H635" className="forging-line-primary" />
      <path ref={push} d="M0 554H635" className="forging-line-secondary" />
      <path ref={push} d="M0 609H635" className="forging-line-primary" />
      <path ref={push} d="M0 631H635" className="forging-line-primary" />
      <path ref={push} d="M0 647H635" className="forging-line-primary" />
      <path ref={push} d="M0 653H635" className="forging-line-secondary" />
      <path ref={push} d="M0 712H635" className="forging-line-primary" />
      <path ref={push} d="M0 733H635" className="forging-line-primary" />
      <path ref={push} d="M0 750H635" className="forging-line-primary" />
      <path ref={push} d="M0 756H635" className="forging-line-secondary" />
      <path ref={push} d="M0 840H635" className="forging-line-primary" />
      <path ref={push} d="M0 846H635" className="forging-line-secondary" />
      <path ref={push} d="M0 860H635" className="forging-line-accent" />

      {/* Decorative diamond lace balustrades */}
      <rect ref={push} x="0" y="609" width="634" height="21" fill="url(#tce-bp-lace)" className="forging-line-secondary" />
      <rect ref={push} x="0" y="712" width="634" height="21" fill="url(#tce-bp-lace)" className="forging-line-secondary" />

      {/* 8 repetitive colonnade bays with pillars, capitals & mullioned windows */}
      {WING_BAYS.map((b, i) => (
        <g key={`${prefix}-bay-${i}`}>
          {/* Top floor */}
          <rect ref={push} x={b.colX} y="550" width="9" height="82" fill="rgba(16, 47, 76, 0.45)" className="forging-line-primary" />
          <rect ref={push} x={b.capX} y="550" width="13" height="5" className="forging-line-secondary" />
          <rect ref={push} x={b.winX} y="574" width="30" height="39" className="forging-line-secondary" />
          <path ref={push} d={`M${b.winX + 15} 574v39 M${b.winX} 587h30`} className="forging-line-secondary" />

          {/* Middle floor */}
          <rect ref={push} x={b.colX} y="649" width="9" height="82" fill="rgba(16, 47, 76, 0.45)" className="forging-line-primary" />
          <rect ref={push} x={b.capX} y="649" width="13" height="5" className="forging-line-secondary" />
          <rect ref={push} x={b.winX} y="669" width="30" height="39" className="forging-line-secondary" />
          <path ref={push} d={`M${b.winX + 15} 669v39 M${b.winX} 682h30`} className="forging-line-secondary" />

          {/* Ground floor */}
          <rect ref={push} x={b.colX} y="751" width="9" height="90" fill="rgba(16, 47, 76, 0.45)" className="forging-line-primary" />
          <rect ref={push} x={b.capX} y="751" width="13" height="5" className="forging-line-secondary" />
          <rect ref={push} x={b.winX} y="771" width="30" height="54" className="forging-line-secondary" />
          <path ref={push} d={`M${b.winX + 15} 771v54 M${b.winX} 784h30`} className="forging-line-secondary" />
        </g>
      ))}
    </g>
  );
}

function TowerHalf({
  prefix,
  pushTower,
  pushDome,
}: {
  prefix: string;
  pushTower: (el: SVGGeometryElement | null) => void;
  pushDome: (el: SVGGeometryElement | null) => void;
}) {
  return (
    <g>
      {/* Dome, finial spire, upper turret drum & ribbing */}
      <path
        ref={pushDome}
        d="M836 188L832 204L834 209L831 215L834 219L821 228Q764 236 743 302L729 310V322L696 341L706 379H836"
        className="forging-line-accent"
      />
      <path ref={pushDome} d="M836 228Q798 230 786 281L729 316" className="forging-line-primary" />
      <path ref={pushDome} d="M836 281H786 M836 289H785L696 344 M836 298H784L706 344 M836 308H782L721 348V377 M836 320H787L728 353V377" className="forging-line-secondary" />
      <rect ref={pushDome} x="781" y="320" width="10" height="58" className="forging-line-primary" />
      <rect ref={pushDome} x="722" y="353" width="10" height="25" className="forging-line-primary" />

      {/* Central tower roof cornice, pilasters, recesses & grand porch */}
      <path ref={pushTower} d="M836 404H602L635 469V845" className="forging-line-accent" />
      <path ref={pushTower} d="M606 413H685L689 418H836 M639 404V382H705V378 M705 382H836 M705 382V404 M705 419V838" className="forging-line-primary" />
      <path ref={pushTower} d="M836 519H774V588 M836 526H781V588 M836 636H774V726 M836 642H782V724" className="forging-line-primary" />
      <path ref={pushTower} d="M836 726H740L755 743H836 M836 733H745" className="forging-line-accent" />
      <path ref={pushTower} d="M836 773H805V843 M836 783H814V843 M836 801H825V843" className="forging-line-secondary" />

      {/* Decorative tower jali panels */}
      {TOWER_JALI_RECTS.map((r, i) => (
        <rect
          key={`${prefix}-jali-${i}`}
          ref={pushTower}
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          fill="url(#tce-bp-lace)"
          className="forging-line-secondary"
        />
      ))}

      {/* Entrance columns */}
      {ENTRANCE_PILLAR_XS.map((p, i) => (
        <g key={`${prefix}-ep-${i}`}>
          <rect ref={pushTower} x={p.shaft} y="748" width="10" height="95" className="forging-line-primary" />
          <rect ref={pushTower} x={p.cap} y="744" width="14" height="6" className="forging-line-secondary" />
          <rect ref={pushTower} x={p.cap} y="839" width="14" height="6" className="forging-line-secondary" />
        </g>
      ))}
    </g>
  );
}

export function TceBlueprintSvg({
  refsObj,
  svgRef,
}: {
  refsObj: React.MutableRefObject<TceBlueprintRefs>;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  const push = (bucket: keyof TceBlueprintRefs) => (el: SVGGeometryElement | null) => {
    if (el && !refsObj.current[bucket].includes(el)) {
      refsObj.current[bucket].push(el);
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1672 941"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="forging-blueprint-svg pointer-events-none absolute inset-0 z-[14] h-full w-full"
    >
      <defs>
        <pattern id="tce-bp-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" stroke="rgba(122, 168, 204, 0.22)" strokeWidth="0.7" fill="none" />
        </pattern>
        <pattern id="tce-bp-lace" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M6 0L12 6L6 12L0 6Z" stroke="rgba(255, 217, 120, 0.42)" strokeWidth="0.7" fill="none" />
        </pattern>
      </defs>

      {/* Architectural drafting grid backdrop */}
      <rect width="1672" height="941" fill="url(#tce-bp-grid)" opacity="0.65" />

      {/* 1. Construction Guidelines (centerline, dome tip, cornice & tower datums) */}
      <g id="construction-guidelines" opacity="0.58">
        <line ref={push("guidelines")} x1="836" y1="50" x2="836" y2="920" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="188" x2="1672" y2="188" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="381" x2="1672" y2="381" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="404" x2="1672" y2="404" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="635" y1="310" x2="635" y2="913" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="1037" y1="310" x2="1037" y2="913" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="866" x2="1672" y2="866" className="forging-line-guide" />
      </g>

      {/* 2. Foundation & Entrance Steps */}
      <g id="foundation">
        <path
          ref={push("foundation")}
          d="M0 882L510 879L575 868H734 M938 868H1097L1162 879L1672 882"
          className="forging-line-accent"
        />
        {STEPS.map((s, i) => (
          <rect
            key={`step-${i}`}
            ref={push("foundation")}
            x={s.x}
            y={s.y}
            width={s.w}
            height="5"
            className={i === 0 || i === STEPS.length - 1 ? "forging-line-primary" : "forging-line-secondary"}
          />
        ))}
      </g>

      {/* 3. Left Wing Structure */}
      <g id="left-wing">
        <WingHalf prefix="l" push={push("leftWing")} />
      </g>

      {/* 4. Right Wing Structure (explicit mirrored geometry of left wing) */}
      <g id="right-wing" transform="translate(1672 0) scale(-1 1)">
        <WingHalf prefix="r" push={push("rightWing")} />
      </g>

      {/* 5 & 6. Central Tower & Dome (left half + explicit mirrored right half) */}
      <g id="central-tower-left">
        <TowerHalf prefix="l" pushTower={push("centralTower")} pushDome={push("dome")} />
      </g>
      <g id="central-tower-right" transform="translate(1672 0) scale(-1 1)">
        <TowerHalf prefix="r" pushTower={push("centralTower")} pushDome={push("dome")} />
      </g>

      {/* Central axis details: clock frame, circular dial, balconies & crest */}
      <g id="central-tower-center">
        <rect ref={push("centralTower")} x="812" y="384" width="47" height="12" fill="url(#tce-bp-lace)" className="forging-line-secondary" />
        <rect ref={push("centralTower")} x="812" y="437" width="47" height="47" className="forging-line-primary" />
        <circle ref={push("centralTower")} cx="836" cy="460" r="16" className="forging-line-accent" />
        <rect ref={push("centralTower")} x="817" y="568" width="38" height="22" className="forging-line-primary" />
        <rect ref={push("centralTower")} x="768" y="590" width="136" height="24" fill="url(#tce-bp-lace)" className="forging-line-primary" />
        <rect ref={push("centralTower")} x="765" y="614" width="142" height="6" className="forging-line-accent" />
        <rect ref={push("centralTower")} x="806" y="671" width="60" height="35" className="forging-line-primary" />
        <rect ref={push("centralTower")} x="791" y="706" width="90" height="18" fill="url(#tce-bp-lace)" className="forging-line-secondary" />
      </g>
    </svg>
  );
}
