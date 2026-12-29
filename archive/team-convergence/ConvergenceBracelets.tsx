import { clamp, smoothstep } from "./engine/seededNoise";

/**
 * Independent SVG Living Bracelets for the Hand-Clasp & Activation sequence:
 * - Left:  Dark metallic blue cuff with glowing engraved A (Ajay)
 * - Right: Antique metallic gold cuff with glowing engraved G (Gokul)
 */
export function ConvergenceBracelets({ progress }: { progress: number }) {
  const show = smoothstep(0.68, 0.74, progress) * (1 - smoothstep(0.84, 0.88, progress));
  if (show <= 0.01) return null;

  const glow = smoothstep(0.75, 0.82, progress);
  const lift = smoothstep(0.81, 0.87, progress);
  const dashOffset = 220 * (1 - clamp(glow));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[24] flex items-center justify-center"
      style={{ opacity: show }}
    >
      <div className="relative h-[min(56vh,460px)] w-[min(92vw,900px)]">
        {/* Ajay's blue metallic cuff (lower left wrist) */}
        <svg
          viewBox="0 0 180 120"
          className="absolute bottom-[10%] left-[12%] h-[90px] w-[135px] -rotate-[22deg] sm:bottom-[14%] sm:left-[20%] sm:h-[115px] sm:w-[170px]"
        >
          <defs>
            <linearGradient id="cuffBlue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#143252" />
              <stop offset="48%" stopColor="#0C1C30" />
              <stop offset="100%" stopColor="#26649B" />
            </linearGradient>
          </defs>
          <rect
            x="22"
            y="20"
            width="136"
            height="80"
            rx="16"
            fill="url(#cuffBlue)"
            stroke="#8BD8FF"
            strokeWidth="3.5"
          />
          <rect
            x="32"
            y="30"
            width="116"
            height="60"
            rx="10"
            fill="none"
            stroke={`rgba(0, 217, 255, ${(0.28 + glow * 0.65).toFixed(2)})`}
            strokeWidth="2"
          />
          <text
            x="90"
            y="78"
            textAnchor="middle"
            fontFamily="'Cinzel', Georgia, serif"
            fontWeight="900"
            fontSize="52"
            fill={`rgba(218, 252, 255, ${(0.45 + glow * 0.55).toFixed(2)})`}
            stroke="#00D9FF"
            strokeWidth="2"
            strokeDasharray="220"
            strokeDashoffset={dashOffset}
            style={{
              opacity: 1 - lift * 0.82,
              transform: `translateY(${-lift * 28}px)`,
              filter: `drop-shadow(0 0 ${8 + glow * 16}px #00D9FF)`,
            }}
          >
            A
          </text>
        </svg>

        {/* Gokul's antique gold metallic cuff (lower right wrist) */}
        <svg
          viewBox="0 0 180 120"
          className="absolute right-[12%] bottom-[10%] h-[90px] w-[135px] rotate-[22deg] sm:right-[20%] sm:bottom-[14%] sm:h-[115px] sm:w-[170px]"
        >
          <defs>
            <linearGradient id="cuffGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6D4814" />
              <stop offset="48%" stopColor="#3D260A" />
              <stop offset="100%" stopColor="#D69A2B" />
            </linearGradient>
          </defs>
          <rect
            x="22"
            y="20"
            width="136"
            height="80"
            rx="16"
            fill="url(#cuffGold)"
            stroke="#FFE082"
            strokeWidth="3.5"
          />
          <rect
            x="32"
            y="30"
            width="116"
            height="60"
            rx="10"
            fill="none"
            stroke={`rgba(255, 194, 48, ${(0.28 + glow * 0.65).toFixed(2)})`}
            strokeWidth="2"
          />
          <text
            x="90"
            y="78"
            textAnchor="middle"
            fontFamily="'Cinzel', Georgia, serif"
            fontWeight="900"
            fontSize="52"
            fill={`rgba(255, 248, 214, ${(0.45 + glow * 0.55).toFixed(2)})`}
            stroke="#FFB925"
            strokeWidth="2"
            strokeDasharray="220"
            strokeDashoffset={dashOffset}
            style={{
              opacity: 1 - lift * 0.82,
              transform: `translateY(${-lift * 28}px)`,
              filter: `drop-shadow(0 0 ${8 + glow * 16}px #FFB925)`,
            }}
          >
            G
          </text>
        </svg>
      </div>
    </div>
  );
}
