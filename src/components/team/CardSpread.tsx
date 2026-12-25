export interface SpreadCardItem {
  id: string;
  src?: string;
  alt: string;
  title: string;
  tag: string;
}

interface CardSpreadProps {
  cards: SpreadCardItem[];
  spread?: boolean;
}

/**
 * Controlled Card Spread deck:
 * - Renders collapsed as a stacked 3-card deck when `spread` is false
 * - Smoothly fans open to both sides when `spread` is true
 */
export function CardSpread({ cards, spread = false }: CardSpreadProps) {
  const count = cards.length;
  if (count === 0) return null;

  const mid = (count - 1) / 2;

  return (
    <div className="flex w-full flex-col items-center">
      <div
        role="region"
        aria-label="The Valkyries — QA & Testing"
        className="relative flex h-[390px] w-full max-w-5xl items-center justify-center select-none sm:h-[480px]"
      >
        {cards.map((card, idx) => {
          const rel = idx - mid;
          const absRel = Math.abs(rel);

          const angle = spread ? rel * 11 : rel * 3;
          const tx = spread ? rel * 305 : rel * 24;
          const arcDrop = spread ? absRel * absRel * 24 : absRel * 4;
          const scale = spread ? 1 : 0.96 - absRel * 0.015;
          const zIndex = count - Math.round(absRel) + (rel >= 0 ? 1 : 0);

          return (
            <div
              key={card.id}
              style={{
                transform: `translate3d(${tx}px, ${arcDrop}px, 0) rotate(${angle}deg) scale(${scale})`,
                zIndex,
                transition:
                  "transform 540ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease, border-color 260ms ease",
                willChange: "transform",
              }}
              className="absolute h-[310px] w-[225px] overflow-hidden rounded-2xl border border-[#D4B074]/45 bg-[#091216] shadow-[0_16px_38px_rgba(0,0,0,0.8)] hover:border-[#FFD580]/90 hover:shadow-[0_24px_54px_rgba(0,0,0,0.9),0_0_24px_rgba(212,176,116,0.3)] sm:h-[395px] sm:w-[285px]"
            >
              {card.src ? (
                <img
                  src={card.src}
                  alt={card.alt}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#142228_0%,#081014_100%)]" />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"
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
