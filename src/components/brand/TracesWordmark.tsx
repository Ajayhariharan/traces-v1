import { useId } from "react";

/**
 * Geometric TRACES wordmark matching the official festival display style
 * (blocky wide caps with solid triangle A), rendered with a subtle watermark fade.
 */
export function TracesWordmark({ className = "" }: { className?: string }) {
  const gradId = `traces-wm-${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 1000 160"
      aria-hidden="true"
      className={`select-none ${className}`}
      fill={`url(#${gradId})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.015" />
        </linearGradient>
      </defs>

      {/* T */}
      <path d="M 14 14 H 164 V 48 H 109 V 146 H 69 V 48 H 14 Z" />

      {/* R (rounded right corner, bold geometric stem + angled leg) */}
      <path d="M 184 14 H 294 C 325 14 342 32 342 58 C 342 80 329 94 307 99 L 348 146 H 298 L 263 102 H 224 V 146 H 184 Z M 224 46 V 71 H 286 C 296 71 302 66 302 58.5 C 302 51 296 46 286 46 Z" />

      {/* A (solid triangle, matching the official TRACES wordmark) */}
      <polygon points="444,12 528,146 360,146" />

      {/* C (wide geometric arc with clean flat cut ends) */}
      <path d="M 670 46 H 592 C 569 46 558 58 558 80 C 558 102 569 114 592 114 H 670 V 146 H 584 C 540 146 516 121 516 80 C 516 39 540 14 584 14 H 670 Z" />

      {/* E (blocky 3-bar geometric E) */}
      <path d="M 692 14 H 826 V 45 H 732 V 65 H 816 V 95 H 732 V 115 H 826 V 146 H 692 Z" />

      {/* S (rounded geometric S) */}
      <path d="M 982 46 H 896 C 885 46 880 51 880 57.5 C 880 64 885 68 896 68 H 938 C 972 68 990 83 990 107 C 990 132 970 146 934 146 H 844 V 114 H 932 C 944 114 950 110 950 103 C 950 96 944 92 932 92 H 890 C 858 92 840 77 840 53 C 840 29 860 14 894 14 H 982 Z" />
    </svg>
  );
}
