/**
 * Living Golden Rune Circle — serves as the REAL asset-loading indicator
 * and reacts dynamically to the user's hold-to-summon charge progress.
 */
const RUNES = [
  "ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ",
  "ᚺ", "ᚾ", "ᛁ", "ᛃ", "ᛇ", "ᛈ", "ᛉ", "ᛊ",
  "ᛏ", "ᛒ", "ᛖ", "ᛗ", "ᛚ", "ᛜ", "ᛞ", "ᛟ",
];

export function WorthinessRuneCircle({
  loadProgress,
  chargeProgress,
  readyPulse,
}: {
  loadProgress: number; // 0..100
  chargeProgress: number; // 0..1
  readyPulse: boolean;
}) {
  const activeRunes = Math.round((loadProgress / 100) * RUNES.length);
  const ringCircumference = 2 * Math.PI * 194;
  const ringOffset = ringCircumference * (1 - loadProgress / 100);
  const chargeGlow = Math.min(1, chargeProgress * 1.15);

  return (
    <div className="worthiness-rune-wrap" aria-hidden="true">
      <svg viewBox="0 0 440 440" fill="none" className="h-full w-full select-none">
        {/* Outer dim engraved ring */}
        <circle
          cx="220"
          cy="220"
          r="204"
          stroke="rgba(180, 134, 61, 0.25)"
          strokeWidth="1.2"
        />
        {/* Inner dim engraved ring */}
        <circle
          cx="220"
          cy="220"
          r="164"
          stroke="rgba(180, 134, 61, 0.22)"
          strokeWidth="1.1"
        />

        {/* Real loading progress arc (rotates from bottom-left up around top) */}
        <circle
          cx="220"
          cy="220"
          r="194"
          stroke={chargeProgress > 0.02 ? "#FFE5A1" : "#E7BC68"}
          strokeWidth={1.6 + chargeGlow * 1.4}
          strokeDasharray={ringCircumference}
          strokeDashoffset={ringOffset}
          strokeLinecap="round"
          transform="rotate(-90 220 220)"
          style={{
            opacity: 0.45 + (loadProgress / 100) * 0.4 + chargeGlow * 0.15,
            transition: "stroke-dashoffset 180ms ease-out",
          }}
        />

        {/* Charge-reactive inner electric-gold aura ring */}
        <circle
          cx="220"
          cy="220"
          r="174"
          stroke={chargeProgress > 0.65 ? "#82E9FF" : "#FFE5A1"}
          strokeWidth={1 + chargeGlow * 1.8}
          opacity={readyPulse ? 0.55 : chargeGlow * 0.75}
        />

        {/* 24 Elder Futhark inscriptions lighting up sequentially with real loading progress */}
        {RUNES.map((glyph, i) => {
          const angleDeg = (i / RUNES.length) * 360 - 90;
          const rad = (angleDeg * Math.PI) / 180;
          const x = 220 + Math.cos(rad) * 182;
          const y = 220 + Math.sin(rad) * 182;
          const isLit = i < activeRunes;
          return (
            <text
              key={i}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${angleDeg + 90} ${x} ${y})`}
              fill={
                chargeProgress > 0.75
                  ? "#FFF5D6"
                  : isLit
                    ? "#FFE5A1"
                    : "rgba(180, 134, 61, 0.24)"
              }
              fontSize="16"
              fontWeight="700"
              style={{
                opacity: isLit ? 0.72 + chargeGlow * 0.28 : 0.3,
                transition: "fill 220ms ease, opacity 220ms ease",
              }}
            >
              {glyph}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
