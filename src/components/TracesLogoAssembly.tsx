import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

/**
 * Animated TRACES wordmark intro:
 * 1. Starts combined and centered as TRCES.
 * 2. As the triangle emblem (A) rises from below, TR and CES slide apart to make room.
 * 3. Once locked together as TRACES, the full logo gently floats in place.
 */
export function TracesLogoAssembly({
  className = "",
  fillContainer = false,
}: {
  className?: string;
  fillContainer?: boolean;
}) {
  const sizeClass = fillContainer
    ? "w-full"
    : "w-[88vw] max-w-[380px] sm:max-w-[540px] md:max-w-[680px] lg:max-w-[820px]";

  return (
    <div
      role="img"
      aria-label={BRAND.name}
      className={`traces-logo-float relative mx-auto aspect-[6.5904/1] select-none ${sizeClass} ${className}`}
    >
      {/* TR (starts shifted right to meet CES, slides left as A arrives) */}
      <div
        aria-hidden="true"
        style={{ left: "0%", width: "35.9826%" }}
        className="traces-tr-split pointer-events-none absolute top-0 z-10 h-full"
      >
        <img
          src={siteConfig.logos.tr}
          alt=""
          draggable={false}
          style={{
            width: "111.1111%",
            height: "224.0664%",
            left: "-5.3368%",
            top: "-53.3195%",
          }}
          className="absolute max-w-none"
        />
      </div>

      {/* CES (starts shifted left to meet TR, slides right as A arrives) */}
      <div
        aria-hidden="true"
        style={{ left: "52.2032%", width: "47.7968%" }}
        className="traces-ces-split pointer-events-none absolute top-0 z-10 h-full"
      >
        <img
          src={siteConfig.logos.ces}
          alt=""
          draggable={false}
          style={{
            width: "103.7037%",
            height: "225%",
            left: "-1.3228%",
            top: "-52.2917%",
          }}
          className="absolute max-w-none"
        />
      </div>

      {/* Triangle rising from bottom between TR and CES */}
      <div
        aria-hidden="true"
        style={{ left: "33.5549%", width: "19.8622%" }}
        className="traces-triangle-rise pointer-events-none absolute top-0 z-20 h-full"
      >
        <img
          src={siteConfig.logos.tracesTriangle}
          alt=""
          draggable={false}
          style={{
            width: "109.8712%",
            height: "143.8202%",
            left: "-4.9356%",
            top: "-21.9101%",
          }}
          className="absolute max-w-none"
        />
      </div>
    </div>
  );
}
