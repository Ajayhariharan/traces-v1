/**
 * Architectural Elevation Blueprint SVG traced directly from /brand/tce-mythic-building.jpg
 * Coordinate system: viewBox="0 0 1600 900" (exact 16:9 match with the building artwork).
 *
 * Key measured anchors:
 * - Ground plinth / steps:  y = 708..768
 * - Left wing colonnade:    x = 0..612,  y = 382..710
 * - Right wing colonnade:   x = 988..1600, y = 382..710
 * - Floor slabs:            y = 382 (terrace), 494 (2nd floor), 602 (1st floor), 708 (ground)
 * - Central tower:          x = 612..988, y = 260..712 (cornice x = 588..1012 at y = 278)
 * - Dome drum & columns:    x = 676..924, y = 188..260
 * - Dome curve & finial:    (676, 190) Q (702, 112) (800, 84) Q (898, 112) (924, 190), tip (800, 48)
 */
export interface TceBlueprintRefs {
  guidelines: SVGGeometryElement[];
  foundation: SVGGeometryElement[];
  leftWing: SVGGeometryElement[];
  rightWing: SVGGeometryElement[];
  centralTower: SVGGeometryElement[];
  dome: SVGGeometryElement[];
}

const LEFT_PILLAR_XS = [44, 108, 172, 236, 300, 364, 428, 492, 556];
const RIGHT_PILLAR_XS = [1044, 1108, 1172, 1236, 1300, 1364, 1428, 1492, 1556];
const DRUM_PILLAR_XS = [694, 738, 862, 906];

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
      viewBox="0 0 1600 900"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="forging-blueprint-svg pointer-events-none absolute inset-0 z-[14] h-full w-full"
    >
      {/* 1. Construction Guidelines (subtle dashed datums & centerline) */}
      <g id="construction-guidelines" opacity="0.55">
        <line ref={push("guidelines")} x1="800" y1="22" x2="800" y2="835" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="382" x2="1600" y2="382" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="494" x2="1600" y2="494" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="602" x2="1600" y2="602" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="0" y1="708" x2="1600" y2="708" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="612" y1="210" x2="612" y2="770" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="988" y1="210" x2="988" y2="770" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="560" y1="48" x2="1040" y2="48" className="forging-line-guide" />
        <line ref={push("guidelines")} x1="560" y1="188" x2="1040" y2="188" className="forging-line-guide" />
        {/* Alignment ticks */}
        <path
          ref={push("guidelines")}
          d="M 792 48 L 808 48 M 604 382 L 620 382 M 980 382 L 996 382 M 604 708 L 620 708 M 980 708 L 996 708"
          className="forging-line-secondary"
        />
      </g>

      {/* 2. Foundation & Courtyard Steps */}
      <g id="foundation">
        <line ref={push("foundation")} x1="0" y1="708" x2="1600" y2="708" className="forging-line-accent" />
        <line ref={push("foundation")} x1="0" y1="718" x2="1600" y2="718" className="forging-line-secondary" />
        <path ref={push("foundation")} d="M 650 718 L 950 718 M 630 732 L 970 732 M 608 748 L 992 748 M 586 764 L 1014 764" className="forging-line-primary" />
        {/* Courtyard flank walls */}
        <path ref={push("foundation")} d="M 0 742 L 352 742 L 352 786 L 0 786" className="forging-line-secondary" />
        <path ref={push("foundation")} d="M 1600 742 L 1248 742 L 1248 786 L 1600 786" className="forging-line-secondary" />
        {/* 4 brazier plinth outlines */}
        <rect ref={push("foundation")} x="332" y="698" width="46" height="44" className="forging-line-secondary" />
        <rect ref={push("foundation")} x="570" y="726" width="44" height="40" className="forging-line-secondary" />
        <rect ref={push("foundation")} x="986" y="726" width="44" height="40" className="forging-line-secondary" />
        <rect ref={push("foundation")} x="1222" y="698" width="46" height="44" className="forging-line-secondary" />
      </g>

      {/* 3. Left Wing Structure (terrace, slabs, pillars, railings, arches) */}
      <g id="left-wing">
        <path ref={push("leftWing")} d="M 0 382 L 612 382 M 0 398 L 612 398 M 0 494 L 612 494 M 0 510 L 612 510 M 0 602 L 612 602 M 0 618 L 612 618" className="forging-line-primary" />
        {/* Balcony railing lines */}
        <path ref={push("leftWing")} d="M 0 468 L 612 468 M 0 578 L 612 578" className="forging-line-secondary" />
        {LEFT_PILLAR_XS.map((x) => (
          <g key={`lp-${x}`}>
            <line ref={push("leftWing")} x1={x} y1="398" x2={x} y2="708" className="forging-line-primary" />
            <rect ref={push("leftWing")} x={x - 16} y="414" width="32" height="44" className="forging-line-secondary" />
            <rect ref={push("leftWing")} x={x - 16} y="524" width="32" height="44" className="forging-line-secondary" />
            <rect ref={push("leftWing")} x={x - 16} y="634" width="32" height="58" className="forging-line-secondary" />
          </g>
        ))}
      </g>

      {/* 4. Right Wing Structure (symmetrical mirror of left wing) */}
      <g id="right-wing">
        <path ref={push("rightWing")} d="M 988 382 L 1600 382 M 988 398 L 1600 398 M 988 494 L 1600 494 M 988 510 L 1600 510 M 988 602 L 1600 602 M 988 618 L 1600 618" className="forging-line-primary" />
        <path ref={push("rightWing")} d="M 988 468 L 1600 468 M 988 578 L 1600 578" className="forging-line-secondary" />
        {RIGHT_PILLAR_XS.map((x) => (
          <g key={`rp-${x}`}>
            <line ref={push("rightWing")} x1={x} y1="398" x2={x} y2="708" className="forging-line-primary" />
            <rect ref={push("rightWing")} x={x - 16} y="414" width="32" height="44" className="forging-line-secondary" />
            <rect ref={push("rightWing")} x={x - 16} y="524" width="32" height="44" className="forging-line-secondary" />
            <rect ref={push("rightWing")} x={x - 16} y="634" width="32" height="58" className="forging-line-secondary" />
          </g>
        ))}
      </g>

      {/* 5. Central Tower & Grand Entrance */}
      <g id="central-tower">
        {/* Outer tower walls & upper cornice */}
        <path
          ref={push("centralTower")}
          d="M 612 710 L 612 292 L 588 278 L 624 260 L 976 260 L 1012 278 L 988 292 L 988 710"
          className="forging-line-accent"
        />
        <line ref={push("centralTower")} x1="612" y1="292" x2="988" y2="292" className="forging-line-primary" />
        {/* Inner rune pilasters */}
        <path
          ref={push("centralTower")}
          d="M 664 292 L 664 708 M 716 292 L 716 708 M 884 292 L 884 708 M 936 292 L 936 708"
          className="forging-line-secondary"
        />
        {/* Top carved emblem frame */}
        <rect ref={push("centralTower")} x="768" y="324" width="64" height="68" className="forging-line-primary" />
        {/* Upper recessed balcony */}
        <rect ref={push("centralTower")} x="742" y="422" width="116" height="84" className="forging-line-primary" />
        <line ref={push("centralTower")} x1="734" y1="506" x2="866" y2="506" className="forging-line-accent" />
        {/* Middle arched hall */}
        <path
          ref={push("centralTower")}
          d="M 744 612 L 744 552 Q 800 512 856 552 L 856 612"
          className="forging-line-primary"
        />
        {/* Ground entrance porch & doorway */}
        <path
          ref={push("centralTower")}
          d="M 708 616 L 892 616 L 892 634 L 708 634 Z"
          className="forging-line-accent"
        />
        <rect ref={push("centralTower")} x="748" y="634" width="104" height="76" className="forging-line-primary" />
        <path ref={push("centralTower")} d="M 772 710 L 772 662 Q 800 644 828 662 L 828 710" className="forging-line-secondary" />
      </g>

      {/* 6. The Crown of TCE — Drum, Dome Curvature, Ribs & Finial */}
      <g id="dome">
        {/* Drum base & cornice */}
        <path ref={push("dome")} d="M 676 260 L 676 202 L 664 190 L 936 190 L 924 202 L 924 260" className="forging-line-primary" />
        {DRUM_PILLAR_XS.map((x) => (
          <line key={`dp-${x}`} ref={push("dome")} x1={x} y1="202" x2={x} y2="260" className="forging-line-secondary" />
        ))}
        {/* Symmetrical outer dome curves meeting at top crown (800, 84) */}
        <path ref={push("dome")} d="M 676 190 Q 702 112 800 84" className="forging-line-accent" />
        <path ref={push("dome")} d="M 924 190 Q 898 112 800 84" className="forging-line-accent" />
        {/* Inner structural dome ribs */}
        <path ref={push("dome")} d="M 728 190 Q 748 122 800 84" className="forging-line-secondary" />
        <path ref={push("dome")} d="M 872 190 Q 852 122 800 84" className="forging-line-secondary" />
        <line ref={push("dome")} x1="800" y1="84" x2="800" y2="190" className="forging-line-secondary" />
        {/* Dome finial spire */}
        <path ref={push("dome")} d="M 786 84 L 800 48 L 814 84" className="forging-line-accent" />
        <circle ref={push("dome")} cx="800" cy="70" r="7" className="forging-line-primary" />
      </g>
    </svg>
  );
}
