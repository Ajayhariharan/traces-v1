/**
 * Original rear-facing Norse Thunder Guardian SVG with independently articulated arms & weapons.
 * - VIEWER'S LEFT:  Enchanted War Hammer (Electric Blue)
 * - VIEWER'S RIGHT: Enchanted Crescent Battle Axe (Odinforce Gold)
 *
 * Uses separate transform groups so GSAP deterministically controls:
 * - Descent, knee compression, recovery stance
 * - Left arm raising hammer (Ajay reveal)
 * - Right arm raising battle axe (Gokul reveal)
 * - Final grounded dual-wielding resting pose
 */
export interface GuardianRigRefs {
  root: HTMLDivElement | null;
  torso: SVGGElement | null;
  legs: SVGGElement | null;
  mantle: SVGGElement | null;
  leftArm: SVGGElement | null;
  rightArm: SVGGElement | null;
  hammerGlow: SVGElement | null;
  axeGlow: SVGElement | null;
  hammerTip: SVGCircleElement | null;
  axeTip: SVGCircleElement | null;
}

export function ThunderGuardianSvg({
  rigRef,
}: {
  rigRef: React.MutableRefObject<GuardianRigRefs>;
}) {
  return (
    <div
      ref={(el) => {
        rigRef.current.root = el;
      }}
      className="mortals-guardian-wrap"
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 410" fill="none" className="h-full w-full overflow-visible select-none">
        <defs>
          <linearGradient id="tg-armor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2A323D" />
            <stop offset="48%" stopColor="#141920" />
            <stop offset="100%" stopColor="#090C11" />
          </linearGradient>
          <linearGradient id="tg-mantle" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1C2430" />
            <stop offset="55%" stopColor="#10151C" />
            <stop offset="100%" stopColor="#05070A" />
          </linearGradient>
          <linearGradient id="tg-blue-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8AE7FF" />
            <stop offset="40%" stopColor="#2D5A78" />
            <stop offset="100%" stopColor="#0B1928" />
          </linearGradient>
          <linearGradient id="tg-gold-blade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0BC" />
            <stop offset="42%" stopColor="#D69E3B" />
            <stop offset="100%" stopColor="#4A2A0A" />
          </linearGradient>
          <radialGradient id="tg-hammer-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F1FCFF" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#48C8FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#159BFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="tg-axe-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#F5BE54" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#C18432" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Grounded contact shadow ellipse */}
        <ellipse cx="160" cy="390" rx="74" ry="12" fill="rgba(0,0,0,0.82)" />

        {/* Legs (separate group for knee compression on impact) */}
        <g
          ref={(el) => {
            rigRef.current.legs = el;
          }}
          style={{ transformOrigin: "160px 386px" }}
        >
          {/* Left leg */}
          <path
            d="M 134 246 L 122 318 L 116 382 L 146 382 L 152 318 L 158 248 Z"
            fill="url(#tg-armor)"
            stroke="#3B4D61"
            strokeWidth="1.2"
          />
          {/* Right leg */}
          <path
            d="M 186 246 L 198 318 L 204 382 L 174 382 L 168 318 L 162 248 Z"
            fill="url(#tg-armor)"
            stroke="#5C4829"
            strokeWidth="1.2"
          />
          {/* Greaves rim highlights */}
          <path d="M 122 322 L 118 374" stroke="#48C8FF" strokeWidth="1.2" strokeOpacity="0.45" />
          <path d="M 198 322 L 202 374" stroke="#F5BE54" strokeWidth="1.2" strokeOpacity="0.45" />
        </g>

        {/* Upper torso + head + articulated arms */}
        <g
          ref={(el) => {
            rigRef.current.torso = el;
          }}
          style={{ transformOrigin: "160px 250px" }}
        >
          {/* LEFT ARM + ENCHANTED WAR HAMMER (viewer's left = AJAY = BLUE) */}
          <g
            ref={(el) => {
              rigRef.current.leftArm = el;
            }}
            style={{ transformOrigin: "118px 132px" }}
          >
            {/* Armored left arm */}
            <path
              d="M 118 128 L 88 166 L 74 218 L 90 222 L 106 174 L 126 144 Z"
              fill="url(#tg-armor)"
              stroke="#48C8FF"
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />
            {/* War Hammer handle */}
            <rect
              x="44"
              y="174"
              width="8"
              height="68"
              rx="2"
              transform="rotate(-24 48 208)"
              fill="#2B2118"
              stroke="#6B7F94"
              strokeWidth="1"
            />
            {/* War Hammer forged head */}
            <g transform="translate(36 160) rotate(-24)">
              <circle
                ref={(el) => {
                  rigRef.current.hammerGlow = el;
                }}
                cx="0"
                cy="0"
                r="46"
                fill="url(#tg-hammer-aura)"
                opacity="0.25"
              />
              <rect
                x="-26"
                y="-16"
                width="52"
                height="32"
                rx="3"
                fill="url(#tg-blue-steel)"
                stroke="#8AE7FF"
                strokeWidth="1.5"
              />
              <path
                d="M -14 -8 L -4 0 L -14 8 M 14 -8 L 4 0 L 14 8"
                stroke="#F1FCFF"
                strokeWidth="1.3"
                strokeOpacity="0.85"
              />
              {/* Invisible world-position anchor for dynamic blue lightning projection */}
              <circle
                ref={(el) => {
                  rigRef.current.hammerTip = el;
                }}
                cx="-20"
                cy="-10"
                r="1"
                fill="transparent"
              />
            </g>
          </g>

          {/* RIGHT ARM + CRESCENT BATTLE AXE (viewer's right = GOKUL = GOLD) */}
          <g
            ref={(el) => {
              rigRef.current.rightArm = el;
            }}
            style={{ transformOrigin: "202px 132px" }}
          >
            {/* Armored right arm */}
            <path
              d="M 202 128 L 232 166 L 246 218 L 230 222 L 214 174 L 194 144 Z"
              fill="url(#tg-armor)"
              stroke="#F5BE54"
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />
            {/* Battle Axe long shaft */}
            <rect
              x="256"
              y="152"
              width="7.5"
              height="96"
              rx="2"
              transform="rotate(20 260 200)"
              fill="#2B2118"
              stroke="#B5893D"
              strokeWidth="1"
            />
            {/* Crescent Battle Axe blade */}
            <g transform="translate(274 150) rotate(20)">
              <circle
                ref={(el) => {
                  rigRef.current.axeGlow = el;
                }}
                cx="8"
                cy="0"
                r="50"
                fill="url(#tg-axe-aura)"
                opacity="0.25"
              />
              <path
                d="M -4 -22 Q 26 -30 34 -4 Q 36 22 4 30 Q 10 8 4 -12 Z"
                fill="url(#tg-gold-blade)"
                stroke="#FFF0BC"
                strokeWidth="1.5"
              />
              <path
                d="M 10 -12 Q 24 0 12 16"
                stroke="#FFF7DD"
                strokeWidth="1.3"
                strokeOpacity="0.88"
              />
              {/* Invisible world-position anchor for dynamic golden lightning projection */}
              <circle
                ref={(el) => {
                  rigRef.current.axeTip = el;
                }}
                cx="26"
                cy="-8"
                r="1"
                fill="transparent"
              />
            </g>
          </g>

          {/* Heavy wind-reactive mantle/cape draped down back */}
          <g
            ref={(el) => {
              rigRef.current.mantle = el;
            }}
            style={{ transformOrigin: "160px 120px" }}
          >
            <path
              d="M 114 126 L 206 126 L 234 334 L 194 316 L 160 348 L 126 318 L 88 336 Z"
              fill="url(#tg-mantle)"
              stroke="#2C3542"
              strokeWidth="1.1"
            />
            {/* Subtle blue left & gold right energy channels on mantle edges */}
            <path d="M 114 134 L 94 320" stroke="#48C8FF" strokeWidth="1.2" strokeOpacity="0.35" />
            <path d="M 206 134 L 226 318" stroke="#F5BE54" strokeWidth="1.2" strokeOpacity="0.35" />
          </g>

          {/* Backplate torso armor */}
          <path
            d="M 116 126 L 160 112 L 204 126 L 190 250 L 160 264 L 130 250 Z"
            fill="url(#tg-armor)"
            stroke="#445263"
            strokeWidth="1.2"
          />
          {/* Dorsal glowing spine channels (blue left / gold right) */}
          <path d="M 148 134 L 148 238" stroke="#48C8FF" strokeWidth="1.4" strokeOpacity="0.48" />
          <path d="M 172 134 L 172 238" stroke="#F5BE54" strokeWidth="1.4" strokeOpacity="0.48" />

          {/* Heavy layered pauldrons */}
          <path
            d="M 96 132 Q 112 104 138 118 L 128 150 Q 108 152 96 132 Z"
            fill="url(#tg-armor)"
            stroke="#48C8FF"
            strokeWidth="1.3"
            strokeOpacity="0.72"
          />
          <path
            d="M 224 132 Q 208 104 182 118 L 192 150 Q 212 152 224 132 Z"
            fill="url(#tg-armor)"
            stroke="#F5BE54"
            strokeWidth="1.3"
            strokeOpacity="0.72"
          />

          {/* Original crested Norse warrior helm (viewed from behind) */}
          <path
            d="M 142 114 L 140 86 Q 160 64 180 86 L 178 114 Z"
            fill="url(#tg-armor)"
            stroke="#6C7D92"
            strokeWidth="1.3"
          />
          {/* Swept-back angular wing crests */}
          <path d="M 142 90 L 124 70 L 146 80" fill="#1C2836" stroke="#8AE7FF" strokeWidth="1.1" />
          <path d="M 178 90 L 196 70 L 174 80" fill="#2A2218" stroke="#FFD978" strokeWidth="1.1" />
        </g>
      </svg>
    </div>
  );
}
