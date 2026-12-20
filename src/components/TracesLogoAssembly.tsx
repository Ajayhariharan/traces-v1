import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

/**
 * Animated TRACES wordmark intro:
 * 1. Starts combined and centered as TRCES.
 * 2. As the triangle emblem (A) rises from below, TR and CES slide apart to make room.
 * 3. Once locked into TRACES, each individual letter (T, R, A, C, E, S) floats
 *    independently around its own center in all directions.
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

  const trImgStyle = {
    width: "111.1111%",
    height: "224.0664%",
    left: "-5.3368%",
    top: "-53.3195%",
  } as const;

  const cesImgStyle = {
    width: "103.7037%",
    height: "225%",
    left: "-1.3228%",
    top: "-52.2917%",
  } as const;

  return (
    <div
      role="img"
      aria-label={BRAND.name}
      className={`relative mx-auto aspect-[6.5904/1] select-none ${sizeClass} ${className}`}
    >
      {/* TR group (starts shifted right to meet CES, slides left as A arrives) */}
      <div
        aria-hidden="true"
        style={{ left: "0%", width: "35.9826%" }}
        className="hero-px-tr pointer-events-none absolute top-0 z-10 h-full"
      >
        <div className="traces-tr-split h-full w-full">
          {/* T — isolated via clip-path and independently floating */}
          <img
            src={siteConfig.logos.tr}
            alt=""
            draggable={false}
            style={{
              ...trImgStyle,
              clipPath: "inset(0 52.4% 0 0)",
              transformOrigin: "26% 46%",
            }}
            className="traces-letter-float-1 absolute max-w-none"
          />
          {/* R — isolated via clip-path and independently floating */}
          <img
            src={siteConfig.logos.tr}
            alt=""
            draggable={false}
            style={{
              ...trImgStyle,
              clipPath: "inset(0 0 0 48.2%)",
              transformOrigin: "71.7% 46%",
            }}
            className="traces-letter-float-2 absolute max-w-none"
          />
        </div>
      </div>

      {/* CES group (starts shifted left to meet TR, slides right as A arrives) */}
      <div
        aria-hidden="true"
        style={{ left: "52.2032%", width: "47.7968%" }}
        className="hero-px-ces pointer-events-none absolute top-0 z-10 h-full"
      >
        <div className="traces-ces-split h-full w-full">
          {/* C — isolated via clip-path and independently floating */}
          <img
            src={siteConfig.logos.ces}
            alt=""
            draggable={false}
            style={{
              ...cesImgStyle,
              clipPath: "inset(0 63.8% 0 0)",
              transformOrigin: "18.3% 45%",
            }}
            className="traces-letter-float-4 absolute max-w-none"
          />
          {/* E — isolated via clip-path and independently floating */}
          <img
            src={siteConfig.logos.ces}
            alt=""
            draggable={false}
            style={{
              ...cesImgStyle,
              clipPath: "inset(0 36.52% 0 36.2%)",
              transformOrigin: "50.3% 45%",
            }}
            className="traces-letter-float-5 absolute max-w-none"
          />
          {/* S — isolated via clip-path and independently floating */}
          <img
            src={siteConfig.logos.ces}
            alt=""
            draggable={false}
            style={{
              ...cesImgStyle,
              clipPath: "inset(0 0 0 63.55%)",
              transformOrigin: "80.6% 45%",
            }}
            className="traces-letter-float-6 absolute max-w-none"
          />
        </div>
      </div>

      {/* A (Triangle emblem rising from bottom between TR and CES, then independently floating) */}
      <div
        aria-hidden="true"
        style={{ left: "33.5549%", width: "19.8622%" }}
        className="hero-px-a pointer-events-none absolute top-0 z-20 h-full"
      >
        <div className="traces-triangle-rise h-full w-full">
          <img
            src={siteConfig.logos.tracesTriangle}
            alt=""
            draggable={false}
            style={{
              width: "109.8712%",
              height: "143.8202%",
              left: "-4.9356%",
              top: "-21.9101%",
              transformOrigin: "50% 50%",
            }}
            className="traces-letter-float-3 absolute max-w-none"
          />
        </div>
      </div>
    </div>
  );
}
