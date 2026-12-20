import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/config/brand";

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
  isCompleted?: boolean;
}

export function computeCountdown(
  targetIso: string,
  nowMs: number = Date.now(),
  endIso?: string
): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const endMs = endIso ? new Date(endIso).getTime() : NaN;
  if (endIso && !Number.isNaN(endMs) && nowMs > endMs) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: false,
      isCompleted: true,
    };
  }
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
      ...(endIso ? { isCompleted: false } : {}),
    };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    isLive: false,
    ...(endIso ? { isCompleted: false } : {}),
  };
}

export interface CountdownProps {
  targetIso: string;
  endIso?: string;
  liveLabel?: string;
  completedLabel?: string;
  size?: "md" | "lg";
  tone?: "default" | "temple";
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Individual mechanical split-flap tile with brushed bronze side hinges
 * and realistic 3D top-to-bottom flap turnover animation.
 */
function FlipTile({
  digit,
  isLarge,
  accent = false,
}: {
  digit: string;
  isLarge: boolean;
  accent?: boolean;
}) {
  const [current, setCurrent] = useState(digit);
  const [previous, setPrevious] = useState(digit);
  const [flipping, setFlipping] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (digit === current) return;
    setPrevious(current);
    setCurrent(digit);
    setFlipping(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setPrevious(digit);
      setFlipping(false);
    }, 520);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [digit, current]);

  const tileSize = isLarge
    ? "h-[3.25rem] w-[1.92rem] min-[390px]:h-[3.7rem] min-[390px]:w-[2.2rem] sm:h-[6.1rem] sm:w-[3.7rem] lg:h-[7rem] lg:w-[4.25rem]"
    : "h-[2.75rem] w-[1.72rem] sm:h-[3.8rem] sm:w-[2.4rem]";

  const fontSize = isLarge
    ? "text-[2.15rem] min-[390px]:text-[2.45rem] sm:text-[4.2rem] lg:text-[4.9rem]"
    : "text-[1.85rem] sm:text-[2.65rem]";

  const colorStyle = accent ? "#6EE7B7" : "#F2ECE1";

  const topHalfBg = "linear-gradient(180deg, #1b272a 0%, #101719 100%)";
  const bottomHalfBg = "linear-gradient(180deg, #0b1113 0%, #182326 100%)";

  const glyphStyle = {
    fontFamily: '"Big Shoulders Stencil Display", "Oswald", "JetBrains Mono", sans-serif',
    fontWeight: 800,
    lineHeight: 1,
    color: colorStyle,
  } as const;

  return (
    <div
      aria-hidden="true"
      className={`relative select-none ${tileSize}`}
      style={{ perspective: "360px" }}
    >
      {/* Outer dark bevel housing */}
      <div className="relative h-full w-full overflow-hidden rounded-[8px] border border-[#A1D0B5]/24 bg-[#070d0f] shadow-[0_12px_26px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)]">
        {/* Static Top Half (shows incoming digit) */}
        <div
          style={{ background: topHalfBg }}
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"
        >
          <span
            style={glyphStyle}
            className={`absolute inset-x-0 top-0 flex h-[200%] items-center justify-center ${fontSize}`}
          >
            {current}
          </span>
        </div>

        {/* Static Bottom Half (shows previous while flipping, then current) */}
        <div
          style={{ background: bottomHalfBg }}
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"
        >
          <span
            style={glyphStyle}
            className={`absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center ${fontSize}`}
          >
            {flipping ? previous : current}
          </span>
        </div>

        {/* Animated Top Flap folding down (previous digit) */}
        {flipping ? (
          <div
            key={`top-${previous}-${current}`}
            style={{
              background: topHalfBg,
              transformOrigin: "bottom center",
              backfaceVisibility: "hidden",
              animation: "flip-top-down 260ms cubic-bezier(0.55, 0.055, 0.675, 0.19) forwards",
            }}
            className="absolute inset-x-0 top-0 z-10 h-1/2 overflow-hidden"
          >
            <span
              style={glyphStyle}
              className={`absolute inset-x-0 top-0 flex h-[200%] items-center justify-center ${fontSize}`}
            >
              {previous}
            </span>
          </div>
        ) : null}

        {/* Animated Bottom Flap unfolding into place (incoming digit) */}
        {flipping ? (
          <div
            key={`bot-${previous}-${current}`}
            style={{
              background: bottomHalfBg,
              transformOrigin: "top center",
              backfaceVisibility: "hidden",
              animation: "flip-bottom-up 260ms cubic-bezier(0.215, 0.61, 0.355, 1) 240ms both",
            }}
            className="absolute inset-x-0 bottom-0 z-10 h-1/2 overflow-hidden"
          >
            <span
              style={glyphStyle}
              className={`absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center ${fontSize}`}
            >
              {current}
            </span>
          </div>
        ) : null}

        {/* Crisp center split seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[2px] -translate-y-1/2 bg-black/85 shadow-[0_1px_0_rgba(255,255,255,0.08)]"
        />
      </div>
    </div>
  );
}

function FlipColon({ isLarge }: { isLarge: boolean }) {
  const dot = isLarge ? "h-1.5 w-1.5 sm:h-2.5 sm:w-2.5" : "h-1.5 w-1.5";
  return (
    <div
      aria-hidden="true"
      className={`flex flex-col items-center justify-center ${
        isLarge ? "gap-3 px-0.5 sm:gap-4 sm:px-1.5" : "gap-2 px-0.5"
      }`}
    >
      <span className={`rounded-[2px] bg-[#D5DDD8]/80 ${dot}`} />
      <span className={`rounded-[2px] bg-[#D5DDD8]/80 ${dot}`} />
    </div>
  );
}

export function Countdown({
  targetIso,
  endIso,
  liveLabel = `${BRAND.shortName} is live`,
  completedLabel = `${BRAND.name} Concluded`,
  size = "md",
  className = "",
}: CountdownProps) {
  const [parts, setParts] = useState<CountdownParts>(() =>
    computeCountdown(targetIso, Date.now(), endIso)
  );

  useEffect(() => {
    const update = () => setParts(computeCountdown(targetIso, Date.now(), endIso));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso, endIso]);

  if (parts.isCompleted) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
        }}
        className={`inline-flex min-h-16 items-center gap-2 rounded-full border px-6 py-3 font-display text-lg font-extrabold text-white shadow-sm ${className}`}
      >
        <span>{completedLabel}</span>
      </div>
    );
  }

  if (parts.isLive) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`glow-btn-assemble inline-flex min-h-16 items-center gap-2.5 rounded-full px-6 py-3 font-display text-lg font-extrabold shadow-sm ${className}`}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#6EE7B7]" />
        <span>{liveLabel}</span>
      </div>
    );
  }

  const cells = [
    { label: "Days", value: pad2(parts.days) },
    { label: "Hrs", value: pad2(parts.hours) },
    { label: "Min", value: pad2(parts.minutes) },
    { label: "Sec", value: pad2(parts.seconds) },
  ];

  const isLarge = size === "lg";

  return (
    <>
      <style>{`
        @keyframes flip-top-down {
          0% { transform: rotateX(0deg); }
          100% { transform: rotateX(-90deg); }
        }
        @keyframes flip-bottom-up {
          0% { transform: rotateX(90deg); }
          100% { transform: rotateX(0deg); }
        }
      `}</style>
      <div
        aria-label={`Countdown to ${BRAND.name}: ${cells.map((c) => `${c.value} ${c.label}`).join(", ")}`}
        className={`inline-flex max-w-full flex-wrap items-start justify-center gap-y-3 ${
          isLarge ? "gap-x-1 sm:gap-x-2" : "gap-x-1"
        } ${className}`}
      >
        {cells.map((cell, idx) => {
          const digits = cell.value.split("");
          const isSeconds = cell.label === "Sec";
          return (
            <div key={cell.label} className="flex items-start">
              <div className="flex flex-col items-center">
                <div className={`flex items-center ${isLarge ? "gap-1.5 sm:gap-2" : "gap-1"}`}>
                  {digits.map((d, dIdx) => (
                    <FlipTile
                      key={dIdx}
                      digit={d}
                      isLarge={isLarge}
                      accent={isSeconds && dIdx === digits.length - 1}
                    />
                  ))}
                </div>
                <span
                  className={`font-mono-hud font-semibold tracking-[0.22em] text-[#A1D0B5] uppercase ${
                    isLarge ? "mt-2 text-[10px] sm:text-[11px]" : "mt-1 text-[9px]"
                  }`}
                >
                  {cell.label}
                </span>
              </div>
              {idx < cells.length - 1 ? (
                <div className={isLarge ? "pt-6 sm:pt-9 lg:pt-10" : "pt-4 sm:pt-5"}>
                  <FlipColon isLarge={isLarge} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
