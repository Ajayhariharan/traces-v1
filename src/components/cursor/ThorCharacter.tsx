/**
 * Comic-style cracked Mjölnir pointer cursor matching the user's reference style.
 * Top-left hammer face sits near the pointer hotspot for precise clicking.
 */
export function ThorCharacter() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="thor-cursor-body h-full w-full overflow-visible select-none"
    >
      <g className="thor-cursor-arm">
        {/* Leather wrist loop at bottom-right end */}
        <path
          d="M 46.5 49.5 C 52.5 46.5, 58.5 50.5, 57 55.2 C 55.5 59.8, 46.5 58.8, 43.2 53.5"
          stroke="#0A0A0A"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* Wrapped brown leather handle */}
        <g transform="rotate(-33 34 35)">
          <rect
            x="29.5"
            y="24"
            width="8.5"
            height="27"
            rx="1.6"
            fill="#8C5230"
            stroke="#0A0A0A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Subtle highlight strip along leather handle */}
          <rect x="33.5" y="25.5" width="2.6" height="24" fill="#AE6B42" opacity="0.7" />
          {/* Dark shaded strip along leather handle */}
          <rect x="30.6" y="25.5" width="1.9" height="24" fill="#5B3118" opacity="0.75" />

          {/* Silver metallic grip bands */}
          <rect x="29.2" y="27.2" width="9.1" height="2.2" rx="0.6" fill="#B5C0C8" stroke="#0A0A0A" strokeWidth="1.2" />
          <rect x="29.2" y="31.4" width="9.1" height="2.2" rx="0.6" fill="#B5C0C8" stroke="#0A0A0A" strokeWidth="1.2" />
          <rect x="29.2" y="35.6" width="9.1" height="2.2" rx="0.6" fill="#B5C0C8" stroke="#0A0A0A" strokeWidth="1.2" />
          <rect x="29.2" y="39.8" width="9.1" height="2.2" rx="0.6" fill="#B5C0C8" stroke="#0A0A0A" strokeWidth="1.2" />
          <rect x="29.2" y="44" width="9.1" height="2.2" rx="0.6" fill="#B5C0C8" stroke="#0A0A0A" strokeWidth="1.2" />

          {/* Upper collar connecting handle to hammer head */}
          <rect
            x="28.3"
            y="21.5"
            width="10.9"
            height="3.4"
            rx="0.9"
            fill="#9BA5AD"
            stroke="#0A0A0A"
            strokeWidth="2.1"
          />

          {/* Bottom metallic pommel cap */}
          <path
            d="M 29.2 48.2 L 33.75 46.2 L 38.3 48.2 L 38.3 53.6 C 38.3 54.4, 37.6 55, 36.8 55 L 30.7 55 C 29.9 55, 29.2 54.4, 29.2 53.6 Z"
            fill="#8D98A1"
            stroke="#0A0A0A"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M 33.75 47.4 L 37.2 49 L 37.2 53.6 L 33.75 53.6 Z"
            fill="#C7D2DA"
            opacity="0.85"
          />
        </g>

        {/* Cracked Comic Mjölnir Hammer Head */}
        <g className="thor-cursor-hammer" transform="rotate(-33 21 17)">
          {/* Main shaded steel block */}
          <path
            d="M 7.5 8.5 L 12 4.5 L 32.5 4.5 L 37 8.5 L 37 22.5 L 32.5 26.5 L 12 26.5 L 7.5 22.5 Z"
            fill="#8D969D"
            stroke="#0A0A0A"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Left dark bevel face */}
          <path
            d="M 7.5 8.5 L 12 4.5 L 12 26.5 L 7.5 22.5 Z"
            fill="#5F6971"
            stroke="#0A0A0A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Right bright bevel face */}
          <path
            d="M 32.5 4.5 L 37 8.5 L 37 22.5 L 32.5 26.5 Z"
            fill="#C7D0D6"
            stroke="#0A0A0A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Subtle top sheen highlight */}
          <path
            d="M 12.6 5.6 L 31.8 5.6 L 31.8 11.2 C 26 9.8, 19 13.5, 12.6 10.6 Z"
            fill="#B7C1C8"
            opacity="0.72"
          />
          {/* Battle-damaged cracks & fissures across the front face */}
          <path
            d="M 12 14.5 L 16.2 13.8 L 19 16.2 L 22.2 14.2 L 25.5 16.8 L 29.8 15 L 32.5 15.8"
            stroke="#2B3238"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 18.8 16.2 L 17.5 19.8 L 14.2 21.6"
            stroke="#2B3238"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 22.2 14.2 L 23.6 10.4 L 26.5 8.8"
            stroke="#2B3238"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 25.5 16.8 L 24.4 20.5 L 27.6 23.2"
            stroke="#2B3238"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 13.8 10 L 16.8 11.8"
            stroke="#E2E8EE"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      </g>
    </svg>
  );
}
