import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PrismCarouselItem {
  id: string;
}

interface PrismCarouselProps<T extends PrismCarouselItem> {
  items: T[];
  active?: boolean;
  renderItem: (item: T, isActive: boolean) => React.ReactNode;
  renderCaption?: (item: T) => React.ReactNode;
}

/**
 * ReactBits-inspired Prism Carousel:
 * - Center card expands to full width in vivid color with a spectral light sweep
 * - Side cards compress into sleek monochrome vertical slices
 * - Starts from item 01 when `active` becomes true and advances every 5s while active
 */
export function PrismCarousel<T extends PrismCarouselItem>({
  items,
  active = true,
  renderItem,
  renderCaption,
}: PrismCarouselProps<T>) {
  const count = items.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (count <= 0) return;
      setActiveIndex((prev) => (prev + delta + count) % count);
    },
    [count]
  );

  // Reset to 01 whenever entering the Coordinators stage
  useEffect(() => {
    if (active) {
      setActiveIndex(0);
    }
  }, [active]);

  useEffect(() => {
    if (!active || count <= 1) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      step(1);
    }, 3000);
    return () => window.clearInterval(id);
  }, [active, count, step, activeIndex]);

  if (count === 0) return null;

  const isMobile = viewportW < 640;
  const isTablet = viewportW >= 640 && viewportW < 1024;
  const maxVisibleOffset = isMobile ? 3 : 5;

  const centerW = isMobile ? 240 : isTablet ? 285 : 325;
  const cardH = isMobile ? 300 : isTablet ? 340 : 365;
  const gap = isMobile ? 10 : 14;

  const getCardWidth = (absOff: number) => {
    if (absOff === 0) return centerW;
    if (absOff === 1) return isMobile ? 84 : 144;
    if (absOff === 2) return isMobile ? 50 : 96;
    if (absOff === 3) return isMobile ? 28 : 66;
    if (absOff === 4) return isMobile ? 0 : 46;
    if (absOff === 5) return isMobile ? 0 : 32;
    return 0;
  };

  const getOffsetX = (offset: number) => {
    if (offset === 0) return 0;
    const sign = offset > 0 ? 1 : -1;
    const abs = Math.abs(offset);
    let x = centerW / 2;
    for (let i = 1; i <= abs; i++) {
      const w = getCardWidth(i);
      x += gap + (i === abs ? w / 2 : w);
    }
    return sign * x;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    }
  };

  const activeItem = items[activeIndex];

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-roledescription="carousel"
      aria-label="TRACES'27 Crew Coordinators"
      className="relative mx-auto w-full select-none focus:outline-none"
    >
      {/* Subtle prismatic ambient glow behind the active center card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[42%] left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50 blur-3xl sm:h-80 sm:w-80"
        style={{
          background:
            "conic-gradient(from 120deg at 50% 50%, rgba(0,229,255,0.2), rgba(212,176,116,0.24), rgba(110,231,183,0.2), rgba(0,229,255,0.2))",
        }}
      />

      {/* Accordion-Slice Prism Stage (masked behind left & right pillars) */}
      <div
        className="relative flex w-full items-center justify-center overflow-hidden"
        style={{
          height: `${cardH + 24}px`,
          WebkitMaskImage: isMobile
            ? "linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)"
            : "linear-gradient(90deg, transparent 0%, transparent 5.5%, black 12%, black 88%, transparent 94.5%, transparent 100%)",
          maskImage: isMobile
            ? "linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)"
            : "linear-gradient(90deg, transparent 0%, transparent 5.5%, black 12%, black 88%, transparent 94.5%, transparent 100%)",
        }}
      >
        {items.map((item, idx) => {
          let offset = idx - activeIndex;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;

          const absOffset = Math.abs(offset);
          if (absOffset > maxVisibleOffset + 1) return null;

          const isCenter = offset === 0;
          const width = getCardWidth(absOffset);
          const height = isCenter ? cardH : Math.round(cardH * (0.76 - (absOffset - 1) * 0.04));
          const tx = getOffsetX(offset);
          const opacity = absOffset > maxVisibleOffset ? 0 : isCenter ? 1 : Math.max(0.42, 0.9 - absOffset * 0.16);
          const zIndex = 40 - absOffset * 5;
          const filter = isCenter
            ? "saturate(1.06) brightness(1.02)"
            : `saturate(0.05) brightness(${(0.72 - absOffset * 0.08).toFixed(2)})`;

          return (
            <div
              key={item.id}
              onClick={() => {
                if (!isCenter) setActiveIndex(idx);
              }}
              style={{
                position: "absolute",
                width: `${width}px`,
                height: `${height}px`,
                transform: `translate3d(${tx.toFixed(1)}px, 0, 0)`,
                opacity,
                zIndex,
                filter,
                transition:
                  "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), width 520ms cubic-bezier(0.22, 1, 0.36, 1), height 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 520ms ease",
                willChange: "transform, width, height, opacity, filter",
              }}
              className={isCenter ? "cursor-default" : "cursor-pointer"}
            >
              <div className="relative h-full w-full overflow-hidden rounded-2xl">
                {renderItem(item, isCenter)}

                {isCenter ? (
                  <div
                    key={`prism-sweep-${activeIndex}`}
                    aria-hidden="true"
                    className="prism-sweep-sheen pointer-events-none absolute inset-0 rounded-2xl"
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Coordinator Name & Role below center card */}
      {renderCaption && activeItem ? (
        <div className="mt-3 min-h-[52px] text-center">{renderCaption(activeItem)}</div>
      ) : null}

      {/* Controls: Prev / Counter / Next */}
      <div className="mt-3 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous coordinator"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/45 bg-[#071011]/85 text-[#F2ECE1] shadow-md transition hover:border-[#6EE7B7] hover:text-[#6EE7B7] active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 px-2 font-mono-hud text-xs font-semibold tracking-[0.16em] text-[#F2ECE1]">
          <span className="text-[#6EE7B7]">{String(activeIndex + 1).padStart(2, "0")}</span>
          <span className="text-white/35">/</span>
          <span className="text-[#D4B074]">{String(count).padStart(2, "0")}</span>
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next coordinator"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/45 bg-[#071011]/85 text-[#F2ECE1] shadow-md transition hover:border-[#6EE7B7] hover:text-[#6EE7B7] active:scale-95"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
