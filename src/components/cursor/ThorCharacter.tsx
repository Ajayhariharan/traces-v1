/**
 * Comic-style cracked Mjölnir hammer cursor icon.
 * Matches the approved hammer reference with bold ink outlines, metallic beveled
 * head, dark lightning cracks, brown leather-wrapped handle, silver bands, and loop strap.
 */
export function ThorCharacter() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="thor-cursor-body h-full w-full overflow-visible select-none"
    >
      <g transform="rotate(14 32 32)">
        {/* Wrist strap loop at bottom of handle */}
        <path
          d="M 27.5 52.5 C 24 58.5, 29.5 62, 33.5 59.5 C 36.2 57.8, 35.5 54, 33.5 52"
          stroke="#0A0614"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Handle dark core */}
        <rect
          x="27.2"
          y="29"
          width="9.6"
          height="21.5"
          rx="1.8"
          fill="#6B3A18"
          stroke="#0A0614"
          strokeWidth="2.4"
        />

        {/* Alternating brown leather wraps & silver grip bands */}
        <path d="M 27.6 33 L 36.4 33" stroke="#CBD5E1" strokeWidth="2.1" />
        <path d="M 27.6 36.8 L 36.4 36.8" stroke="#0A0614" strokeWidth="1.2" />
        <path d="M 27.6 39.2 L 36.4 39.2" stroke="#CBD5E1" strokeWidth="2.1" />
        <path d="M 27.6 43 L 36.4 43" stroke="#0A0614" strokeWidth="1.2" />
        <path d="M 27.6 45.4 L 36.4 45.4" stroke="#CBD5E1" strokeWidth="2.1" />

        {/* Silver pommel cap */}
        <path
          d="M 26.2 48.2 L 37.8 48.2 L 35.8 53.2 L 28.2 53.2 Z"
          fill="#CBD5E1"
          stroke="#0A0614"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M 29.2 49.6 L 34.4 49.6" stroke="#F8FAFC" strokeWidth="1.2" strokeLinecap="round" />

        {/* Main metallic hammer head */}
        <rect
          x="13"
          y="9.5"
          width="38"
          height="21"
          rx="4.2"
          fill="#94A3B8"
          stroke="#0A0614"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Left bright metallic bevel */}
        <path
          d="M 15.2 12 L 21 12 L 21 28 L 15.2 28 C 14.3 28 14.3 27.2 14.3 26.2 L 14.3 13.8 C 14.3 12.8 14.3 12 15.2 12 Z"
          fill="#E2E8F0"
        />

        {/* Right shaded metallic bevel */}
        <path
          d="M 43 12 L 48.8 12 C 49.7 12 49.7 12.8 49.7 13.8 L 49.7 26.2 C 49.7 27.2 49.7 28 48.8 28 L 43 28 Z"
          fill="#64748B"
        />

        {/* Inner face specular highlight */}
        <path
          d="M 22.5 11.4 L 41.5 11.4 L 41.5 16.5 L 22.5 19 Z"
          fill="#CBD5E1"
          opacity="0.72"
        />
        <path
          d="M 33 11.4 L 41.5 11.4 L 40 15.5 L 34.5 14 Z"
          fill="#F8FAFC"
          opacity="0.65"
        />

        {/* Left & right vertical bevel ink creases */}
        <path d="M 21 10 L 21 30" stroke="#0A0614" strokeWidth="1.9" />
        <path d="M 43 10 L 43 30" stroke="#0A0614" strokeWidth="1.9" />

        {/* Iconic branched cracks across the steel face */}
        <path
          d="M 21.5 18.2 L 26.5 19.6 L 31.2 16.8 L 35.8 20.6 L 42.5 19.8"
          stroke="#0A0614"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 26.5 19.6 L 28.4 24.4 L 26.2 28.5"
          stroke="#0A0614"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 35.8 20.6 L 33.4 24.2 L 36.8 28"
          stroke="#0A0614"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 31.2 16.8 L 29.8 12.6"
          stroke="#0A0614"
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* Subtle blue Odinforce glint inside crack */}
        <path
          d="M 26.5 19.6 L 31.2 16.8 L 35.8 20.6"
          stroke="#7DD3FC"
          strokeWidth="0.7"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
    </svg>
  );
}
