import { clamp, smoothstep } from "./engine/seededNoise";

/**
 * Real-time SVG vector typography for THE CONVERGENCE finale:
 *   AJAY × GOKUL   (Unicode × U+00D7, zero static title image!)
 *
 * - A & G are driven continuously from the bracelet extraction progress.
 * - J, A, Y (blue lightning) and O, K, U, L (golden solar fire) reveal
 *   letter-by-letter via animated stroke-dashoffset + luminous metallic fills.
 * - × symbol forms at center where blue & gold arcs collide.
 */
export function ConvergenceTitleSvg({
  progress,
}: {
  progress: number;
}) {
  const showTitle = smoothstep(0.83, 0.86, progress);
  const exitFade = 1 - smoothstep(0.96, 0.995, progress);
  const masterOpacity = showTitle * exitFade;

  if (masterOpacity <= 0.005) return null;

  // Individual letter reveal curves (0.86 -> 0.925)
  const a1 = smoothstep(0.835, 0.865, progress);
  const j = smoothstep(0.862, 0.882, progress);
  const a2 = smoothstep(0.878, 0.896, progress);
  const y = smoothstep(0.892, 0.912, progress);

  const g = smoothstep(0.835, 0.865, progress);
  const o = smoothstep(0.862, 0.882, progress);
  const k = smoothstep(0.875, 0.893, progress);
  const u = smoothstep(0.888, 0.905, progress);
  const l = smoothstep(0.9, 0.918, progress);

  const cross = smoothstep(0.902, 0.928, progress);
  const fillGlow = smoothstep(0.905, 0.935, progress);

  // Shared-element extraction glide for first A (left) and G (right)
  const extractT = smoothstep(0.825, 0.878, progress);
  const aOffsetX = (1 - extractT) * 145;
  const aOffsetY = (1 - extractT) * 58;
  const gOffsetX = -(1 - extractT) * 145;
  const gOffsetY = (1 - extractT) * 58;

  const dash = (v: number) => 420 * (1 - clamp(v));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[26] flex items-center justify-center px-3 sm:px-8"
      style={{ opacity: masterOpacity }}
    >
      <svg
        viewBox="0 0 1200 220"
        className="h-auto w-full max-w-[min(92vw,1180px)] overflow-visible"
        role="img"
        aria-label="AJAY × GOKUL"
      >
        <defs>
          <linearGradient id="convAjayGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECFCFF" />
            <stop offset="38%" stopColor="#77DEFF" />
            <stop offset="72%" stopColor="#1486FF" />
            <stop offset="100%" stopColor="#004FC2" />
          </linearGradient>

          <linearGradient id="convGokulGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF5C4" />
            <stop offset="38%" stopColor="#FFCA3C" />
            <stop offset="72%" stopColor="#FF8619" />
            <stop offset="100%" stopColor="#C94E00" />
          </linearGradient>

          <linearGradient id="convCrossGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#94ECFF" />
            <stop offset="50%" stopColor="#FFF5D4" />
            <stop offset="100%" stopColor="#FFBF36" />
          </linearGradient>

          <filter id="convBlueGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="convGoldGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* AJAY (left half, centered against × at x=600) */}
        <g
          fontFamily="'Cinzel', Georgia, serif"
          fontWeight="800"
          fontSize="132"
          textAnchor="middle"
          filter={fillGlow > 0.1 ? "url(#convBlueGlow)" : undefined}
        >
          {/* Extracted A gliding smoothly from Ajay's bracelet into slot 1 */}
          <text
            x={160 + aOffsetX}
            y={152 + aOffsetY}
            fill="url(#convAjayGrad)"
            fillOpacity={clamp(a1)}
            stroke="#D6FAFF"
            strokeWidth={2.5}
            strokeDasharray={420}
            strokeDashoffset={dash(a1)}
            transform={`scale(${0.75 + 0.25 * extractT})`}
            style={{ transformOrigin: "160px 110px" }}
          >
            A
          </text>
          <text
            x={258}
            y={152}
            fill="url(#convAjayGrad)"
            fillOpacity={clamp((j - 0.15) * 1.2)}
            stroke="#D6FAFF"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(j)}
          >
            J
          </text>
          <text
            x={354}
            y={152}
            fill="url(#convAjayGrad)"
            fillOpacity={clamp((a2 - 0.15) * 1.2)}
            stroke="#D6FAFF"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(a2)}
          >
            A
          </text>
          <text
            x={462}
            y={152}
            fill="url(#convAjayGrad)"
            fillOpacity={clamp((y - 0.15) * 1.2)}
            stroke="#D6FAFF"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(y)}
          >
            Y
          </text>
        </g>

        {/* Optically centered Unicode multiplication symbol × (U+00D7) */}
        <text
          x={565}
          y={136}
          textAnchor="middle"
          fontFamily="system-ui, sans-serif"
          fontWeight="300"
          fontSize="82"
          fill="url(#convCrossGrad)"
          fillOpacity={cross}
          style={{
            transform: `scale(${0.4 + 0.6 * cross})`,
            transformOrigin: "565px 110px",
          }}
        >
          ×
        </text>

        {/* GOKUL (right half) */}
        <g
          fontFamily="'Cinzel', Georgia, serif"
          fontWeight="800"
          fontSize="132"
          textAnchor="middle"
          filter={fillGlow > 0.1 ? "url(#convGoldGlow)" : undefined}
        >
          {/* Extracted G gliding smoothly from Gokul's bracelet into slot 1 */}
          <text
            x={678 + gOffsetX}
            y={152 + gOffsetY}
            fill="url(#convGokulGrad)"
            fillOpacity={clamp(g)}
            stroke="#FFF4CC"
            strokeWidth={2.5}
            strokeDasharray={420}
            strokeDashoffset={dash(g)}
            transform={`scale(${0.75 + 0.25 * extractT})`}
            style={{ transformOrigin: "678px 110px" }}
          >
            G
          </text>
          <text
            x={794}
            y={152}
            fill="url(#convGokulGrad)"
            fillOpacity={clamp((o - 0.15) * 1.2)}
            stroke="#FFF4CC"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(o)}
          >
            O
          </text>
          <text
            x={908}
            y={152}
            fill="url(#convGokulGrad)"
            fillOpacity={clamp((k - 0.15) * 1.2)}
            stroke="#FFF4CC"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(k)}
          >
            K
          </text>
          <text
            x={1016}
            y={152}
            fill="url(#convGokulGrad)"
            fillOpacity={clamp((u - 0.15) * 1.2)}
            stroke="#FFF4CC"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(u)}
          >
            U
          </text>
          <text
            x={1114}
            y={152}
            fill="url(#convGokulGrad)"
            fillOpacity={clamp((l - 0.15) * 1.2)}
            stroke="#FFF4CC"
            strokeWidth={2.2}
            strokeDasharray={420}
            strokeDashoffset={dash(l)}
          >
            L
          </text>
        </g>
      </svg>
    </div>
  );
}
