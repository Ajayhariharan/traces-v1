/**
 * Realistic forged-steel Asgardian Mjölnir (no cartoon outlines).
 * Uses layered metallic bevel gradients, brushed steel highlights, antique gold
 * Norse engravings, subtle electric-blue hairline seams, and leather-wrapped grip.
 */
export function MjolnirSvg({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 260"
      fill="none"
      aria-hidden="true"
      className={`h-full w-full select-none ${className}`}
    >
      <defs>
        <linearGradient id="mj-steel-front" x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="22%" stopColor="#94A3B8" />
          <stop offset="56%" stopColor="#475569" />
          <stop offset="85%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="mj-steel-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="45%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="mj-steel-side" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="60%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#090D16" />
        </linearGradient>
        <linearGradient id="mj-steel-bottom" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0B1120" />
          <stop offset="50%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#090D16" />
        </linearGradient>
        <linearGradient id="mj-gold-metal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF1BA" />
          <stop offset="38%" stopColor="#D4A44B" />
          <stop offset="72%" stopColor="#9A6D1F" />
          <stop offset="100%" stopColor="#5C3E0E" />
        </linearGradient>
        <linearGradient id="mj-leather" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2A150B" />
          <stop offset="35%" stopColor="#5A301A" />
          <stop offset="70%" stopColor="#3E2011" />
          <stop offset="100%" stopColor="#1B0D06" />
        </linearGradient>
        <filter id="mj-arc-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Handle leans diagonally upper-right (~22°) while lower head face stays horizontal on pedestal */}
      <g transform="rotate(22 120 185)">
        {/* Braided leather wrist strap */}
        <path
          d="M 120 28 C 134 2, 166 10, 146 38 C 136 52, 124 44, 120 34"
          stroke="#3D2011"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 120 28 C 134 2, 166 10, 146 38"
          stroke="#8B5A3C"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Forged steel pommel cap */}
        <path
          d="M 106 28 L 134 28 L 138 40 L 102 40 Z"
          fill="url(#mj-steel-front)"
        />
        <rect x="103" y="38" width="34" height="5" rx="1.5" fill="url(#mj-gold-metal)" />

        {/* Leather-wrapped grip with stitched shadows */}
        <rect x="109" y="43" width="22" height="96" rx="2.5" fill="url(#mj-leather)" />
        {[52, 62, 72, 82, 92, 102, 112, 122, 132].map((y) => (
          <path
            key={y}
            d={`M 109 ${y} L 131 ${y + 5}`}
            stroke="#160A04"
            strokeWidth="1.6"
            opacity="0.85"
          />
        ))}
        {/* Ornate collars */}
        <rect x="106" y="78" width="28" height="6" rx="1.2" fill="url(#mj-steel-top)" />
        <rect x="102" y="130" width="36" height="10" rx="2" fill="url(#mj-gold-metal)" />
      </g>

      {/* MASSIVE HORIZONTAL FORGED HEAD — bottom face perfectly flat to rest on stone slab */}
      <g>
        {/* Dark lower chamfer (rests directly on slab at y=224) */}
        <path
          d="M 38 158 L 202 158 L 214 172 L 214 210 L 198 224 L 42 224 L 26 210 L 26 172 Z"
          fill="url(#mj-steel-bottom)"
        />
        {/* Main sculpted front plate */}
        <path
          d="M 42 162 L 198 162 L 206 172 L 206 206 L 194 216 L 46 216 L 34 206 L 34 172 Z"
          fill="url(#mj-steel-front)"
        />
        {/* Top metallic bevel catch-light */}
        <path
          d="M 42 162 L 198 162 L 190 174 L 50 174 Z"
          fill="url(#mj-steel-top)"
          opacity="0.88"
        />
        {/* Left & right angled striking cheeks */}
        <path d="M 26 172 L 34 172 L 34 206 L 26 210 Z" fill="#CBD5E1" opacity="0.45" />
        <path d="M 214 172 L 206 172 L 206 206 L 214 210 Z" fill="url(#mj-steel-side)" />

        {/* Subtle metallic weathering scratches */}
        <path
          d="M 62 178 L 84 184 M 154 176 L 176 181 M 92 204 L 118 202 M 136 206 L 160 198"
          stroke="#E2E8F0"
          strokeWidth="0.8"
          opacity="0.32"
          strokeLinecap="round"
        />

        {/* Recessed ancient gold Norse border inlay */}
        <path
          d="M 54 176 L 186 176 L 192 184 L 192 198 L 184 206 L 56 206 L 48 198 L 48 184 Z"
          fill="none"
          stroke="url(#mj-gold-metal)"
          strokeWidth="1.8"
          opacity="0.92"
        />

        {/* Fine glowing electric-blue Odinforce hairline runes */}
        <g filter="url(#mj-arc-glow)" stroke="#7DEBFF" strokeWidth="1.35" strokeLinecap="round" opacity="0.9">
          <path d="M 70 191 L 84 181 L 98 191 L 84 201 Z" />
          <path d="M 106 191 L 134 191 M 120 181 L 120 201" stroke="#E8FAFF" />
          <path d="M 142 191 L 156 181 L 170 191 L 156 201 Z" />
        </g>

        {/* Central antique gold stud */}
        <circle cx="120" cy="191" r="4" fill="url(#mj-gold-metal)" />
        {/* Crisp top electric edge reflection */}
        <path d="M 48 163 L 192 163" stroke="#E8FAFF" strokeWidth="1.2" opacity="0.65" />
      </g>
    </svg>
  );
}
