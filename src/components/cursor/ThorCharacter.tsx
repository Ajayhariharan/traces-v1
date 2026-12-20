/**
 * Miniature comic-style animated flying Thor character holding Mjölnir.
 * Designed for crisp legibility at 44–52px against both dark and light backgrounds.
 * Leading hammer head is anchored near viewBox (52, 26) to align with the pointer hotspot.
 */
export function ThorCharacter() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="thor-cursor-body h-full w-full overflow-visible select-none"
    >
      {/* Flowing bright red cape trailing behind */}
      <g className="thor-cursor-cape">
        <path
          d="M 33 24 C 24 22, 14 25, 4 31 C 10 34, 15 36, 9 41 C 18 40, 27 36, 35 31 Z"
          fill="#DC2626"
          stroke="#0A0614"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 31 27 C 22 28, 15 31, 9 35"
          stroke="#991B1B"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 29 24.5 C 21 25, 13 27.5, 7 30.5"
          stroke="#F87171"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>

      {/* Legs bent backwards in flying pose */}
      <g className="thor-cursor-legs">
        <path
          d="M 29 36 L 19 42 L 13 48"
          stroke="#0A0614"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 29 36 L 19 42 L 13 48"
          stroke="#1E293B"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Boot wrap */}
        <path
          d="M 18 43 L 13 48"
          stroke="#94A3B8"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 32 39 L 25 46 L 20 51"
          stroke="#0A0614"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 32 39 L 25 46 L 20 51"
          stroke="#334155"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Armored torso */}
      <g>
        <path
          d="M 28 31 L 36 24 L 44 29 L 36 40 L 28 36 Z"
          fill="#1E293B"
          stroke="#0A0614"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Iconic silver Asgardian chest discs */}
        <circle cx="35.5" cy="28.5" r="1.7" fill="#E2E8F0" stroke="#0A0614" strokeWidth="0.9" />
        <circle cx="39.5" cy="30.5" r="1.7" fill="#CBD5E1" stroke="#0A0614" strokeWidth="0.9" />
        <circle cx="33.5" cy="32.5" r="1.6" fill="#CBD5E1" stroke="#0A0614" strokeWidth="0.9" />
        <circle cx="37.2" cy="34.2" r="1.6" fill="#94A3B8" stroke="#0A0614" strokeWidth="0.9" />
        {/* Golden belt accent */}
        <path d="M 29.5 34.8 L 36.2 38.6" stroke="#FFD166" strokeWidth="2.1" strokeLinecap="round" />
      </g>

      {/* Golden flowing hair */}
      <g className="thor-cursor-hair">
        <path
          d="M 38 17 C 33 17, 29 20, 27 25 C 31 24, 34 24, 37 25 Z"
          fill="#F5B642"
          stroke="#0A0614"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>

      {/* Head & silver winged Norse helmet */}
      <g className="thor-cursor-head">
        <circle cx="40.5" cy="20.5" r="5" fill="#FCD3B0" stroke="#0A0614" strokeWidth="1.8" />
        {/* Helmet dome */}
        <path
          d="M 35.6 19.5 C 36.5 14.5, 43.8 14.2, 45.4 18.8 L 35.6 19.5 Z"
          fill="#CBD5E1"
          stroke="#0A0614"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Helmet wing */}
        <path
          d="M 37.8 17.6 L 31.8 11.8 L 34.5 18.8 Z"
          fill="#F8FAFC"
          stroke="#0A0614"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Small glowing electric-blue eyes */}
        <g className="thor-cursor-eyes">
          <ellipse cx="42.5" cy="20.4" rx="1.2" ry="0.9" fill="#38BDF8" />
          <circle cx="42.6" cy="20.4" r="0.55" fill="#E8FAFF" />
        </g>
        {/* Tiny helmet nose guard */}
        <path d="M 43.8 18.8 L 44.3 21.4" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Leading arm + Mjölnir hammer (hotspot sits near hammer head center x=52, y=26) */}
      <g className="thor-cursor-arm">
        {/* Armored leading arm */}
        <path
          d="M 39 27 L 46 27.5"
          stroke="#0A0614"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 39 27 L 46 27.5"
          stroke="#CBD5E1"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Hammer handle */}
        <path
          d="M 44 29 L 50.5 24"
          stroke="#0A0614"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M 44 29 L 50.5 24"
          stroke="#92400E"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Mjölnir head (leading strike surface right at pointer hotspot) */}
        <g className="thor-cursor-hammer">
          <rect
            x="47.2"
            y="18.2"
            width="10.8"
            height="8.4"
            rx="1.6"
            transform="rotate(-22 52.6 22.4)"
            fill="#94A3B8"
            stroke="#0A0614"
            strokeWidth="1.9"
          />
          <rect
            x="48.5"
            y="19.3"
            width="8.2"
            height="3.2"
            rx="0.8"
            transform="rotate(-22 52.6 22.4)"
            fill="#E2E8F0"
            opacity="0.85"
          />
          {/* Subtle electric-blue rune highlight on hammer face */}
          <path
            d="M 50.6 23.2 L 54.4 21.8"
            stroke="#38BDF8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}
