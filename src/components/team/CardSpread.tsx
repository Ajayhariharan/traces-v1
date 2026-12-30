import type { CSSProperties, RefObject } from "react";

export interface SpreadCardItem {
  id: string;
  src?: string;
  alt: string;
  title: string;
  tag: string;
  fit?: "cover" | "contain";
  imgClassName?: string;
  overlayClassName?: string;
}

interface CardSpreadProps {
  cards: SpreadCardItem[];
  spread?: boolean | number;
  containerRef?: RefObject<HTMLDivElement | null>;
  ariaLabel?: string;
}

/**
 * Controlled Card Spread deck:
 * - Renders collapsed as a stacked 3-card deck when `--spread` is 0
 * - Smoothly fans open to both sides as `--spread` progresses from 0 -> 1
 */
export function CardSpread({
  cards,
  spread = 0,
  containerRef,
  ariaLabel = "The Valkyries — QA & Testing",
}: CardSpreadProps) {
  const count = cards.length;
  if (count === 0) return null;

  const mid = (count - 1) / 2;
  const initialSpread = typeof spread === "boolean" ? (spread ? 1 : 0) : spread;

  return (
    <div
      ref={containerRef}
      style={{ "--spread": initialSpread } as CSSProperties}
      className="flex w-full flex-col items-center"
    >
      <div
        role="region"
        aria-label={ariaLabel}
        className="relative flex h-[390px] w-full max-w-5xl items-center justify-center select-none [--spread-scale:0.46] [--spread-x:96px] sm:h-[480px] sm:[--spread-scale:1] sm:[--spread-x:281px]"
      >
        {cards.map((card, idx) => {
          const rel = idx - mid;
          const absRel = Math.abs(rel);
          const zIndex = count - Math.round(absRel) + (rel >= 0 ? 1 : 0);

          return (
            <div
              key={card.id}
              style={
                {
                  "--rel": rel,
                  "--abs-rel": absRel,
                  "--abs-rel-sq": absRel * absRel,
                  transform:
                    "translate3d(calc((24px + var(--spread-x, 281px) * var(--spread, 0)) * var(--rel)), calc((4 * var(--abs-rel) + (24 * var(--abs-rel-sq) - 4 * var(--abs-rel)) * var(--spread, 0)) * 1px), 0) rotate(calc((3 + 8 * var(--spread, 0)) * var(--rel) * 1deg)) scale(calc((0.96 - 0.015 * var(--abs-rel)) + (var(--spread-scale, 1) - 0.96 + 0.015 * var(--abs-rel)) * var(--spread, 0)))",
                  zIndex,
                  transition: "box-shadow 260ms ease",
                  willChange: "transform",
                } as CSSProperties
              }
              className="group absolute h-[310px] w-[225px] overflow-hidden rounded-2xl bg-[#091216] shadow-[0_16px_38px_rgba(0,0,0,0.8)] hover:shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_24px_rgba(212,176,116,0.28)] sm:h-[395px] sm:w-[285px]"
            >
              {card.src ? (
                card.fit === "contain" ? (
                  <>
                    <img
                      src={card.src}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full scale-110 object-cover object-center opacity-55 blur-xl"
                    />
                    <img
                      src={card.src}
                      alt={card.alt}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      style={{
                        WebkitMaskImage:
                          "linear-gradient(to bottom, transparent 14%, black 28%, black 72%, transparent 86%)",
                        maskImage:
                          "linear-gradient(to bottom, transparent 14%, black 28%, black 72%, transparent 86%)",
                      }}
                      className="absolute inset-0 h-full w-full object-contain object-center"
                    />
                  </>
                ) : (
                  <img
                    src={card.src}
                    alt={card.alt}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className={card.imgClassName ?? "h-full w-full object-cover object-top"}
                  />
                )
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#142228_0%,#081014_100%)]">
                  <svg
                    viewBox="0 0 120 140"
                    aria-hidden="true"
                    className="h-36 w-36 text-slate-300/20 drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] sm:h-44 sm:w-44"
                    fill="currentColor"
                  >
                    <circle cx="60" cy="44" r="24" />
                    <path d="M18 128c0-25 18.8-42 42-42s42 17 42 42v6H18v-6z" />
                  </svg>
                </div>
              )}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${card.overlayClassName ?? "bg-gradient-to-t from-black/85 via-black/15 to-transparent"}`}
              />
              {/* Golden corner frame borders at top-left and bottom-right alone */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-11 w-11 rounded-tl-2xl border-t-[2.5px] border-l-[2.5px] border-[#D4B074] drop-shadow-[0_0_8px_rgba(212,176,116,0.45)] transition-colors duration-300 group-hover:border-[#FFD580]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-11 w-11 rounded-br-2xl border-r-[2.5px] border-b-[2.5px] border-[#D4B074] drop-shadow-[0_0_8px_rgba(212,176,116,0.45)] transition-colors duration-300 group-hover:border-[#FFD580]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 text-left">
                <p className="font-mono-hud text-[9.5px] font-bold tracking-[0.16em] text-[#6EE7B7] uppercase">
                  {card.tag}
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-[#F2ECE1] sm:text-base">
                  {card.title}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
