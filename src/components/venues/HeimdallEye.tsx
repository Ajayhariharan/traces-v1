/**
 * Custom ornate golden Heimdall's Eye emblem (SVG).
 */
export function HeimdallEye({ size = 56 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      <defs>
        <radialGradient id="hv-iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#070311" />
          <stop offset="32%" stopColor="#070311" />
          <stop offset="50%" stopColor="#FFF1BA" />
          <stop offset="78%" stopColor="#FFD166" />
          <stop offset="100%" stopColor="#B98B3D" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="hv-ring-cw">
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="#FFD166"
          strokeWidth="1.2"
          strokeDasharray="8 6 3 6"
          strokeOpacity="0.85"
        />
        <circle cx="32" cy="3" r="1.6" fill="#00D4FF" />
        <circle cx="32" cy="61" r="1.6" fill="#00D4FF" />
      </g>

      <g className="hv-ring-ccw">
        <circle
          cx="32"
          cy="32"
          r="23"
          fill="none"
          stroke="#4DE8FF"
          strokeWidth="0.9"
          strokeDasharray="2 5"
          strokeOpacity="0.7"
        />
      </g>

      <path
        d="M 10 32 C 18 19, 46 19, 54 32 C 46 45, 18 45, 10 32 Z"
        fill="#110F1E"
        stroke="#FFD166"
        strokeWidth="1.8"
      />
      <circle cx="32" cy="32" r="9.5" fill="url(#hv-iris)" />
      <circle cx="32" cy="32" r="4" fill="#070311" stroke="#FFF1BA" strokeWidth="1" />
      <circle cx="30.5" cy="30" r="1.3" fill="#FFF1BA" />
    </svg>
  );
}
