import { useEffect, useState } from "react";
import { computeCountdown, type CountdownParts } from "@/components/Countdown";
import { BRAND } from "@/config/brand";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function FloatingUnit({
  value,
  label,
  isAccent = false,
}: {
  value: string;
  label: string;
  isAccent?: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-baseline gap-0.5 sm:gap-1">
        {value.split("").map((digit, i) => (
          <span
            key={`${label}-${i}-${digit}`}
            aria-hidden="true"
            className={`bifrost-countdown-digit bifrost-countdown-digit-enter inline-block select-none text-[2.75rem] min-[390px]:text-[3.2rem] sm:text-[4.8rem] lg:text-[5.8rem] ${
              isAccent && i === value.length - 1 ? "bifrost-countdown-digit--accent" : ""
            }`}
          >
            {digit}
          </span>
        ))}
      </div>
      <span className="bifrost-countdown-unit mt-2 font-mono-hud text-[9.5px] font-semibold uppercase sm:mt-2.5 sm:text-[10.5px]">
        {label}
      </span>
    </div>
  );
}

/**
 * Floating monumental countdown presentation for THE LIVING BIFROST (Phase 1).
 * Reuses the exact existing `computeCountdown` calculation from Countdown.tsx.
 */
export function BifrostCountdown({
  targetIso,
  endIso,
  liveLabel = `${BRAND.shortName} is live`,
  completedLabel = `${BRAND.name} Concluded`,
}: {
  targetIso: string;
  endIso?: string;
  liveLabel?: string;
  completedLabel?: string;
}) {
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
        className="bifrost-chip inline-flex min-h-14 items-center gap-2 px-6 py-3 font-display text-lg font-extrabold"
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
        className="bifrost-btn-primary inline-flex min-h-14 items-center gap-2.5 px-6 py-3 font-display text-lg font-extrabold"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#39FFD1] shadow-[0_0_12px_#39FFD1]" />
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

  return (
    <div
      aria-label={`Countdown to ${BRAND.name}: ${cells.map((c) => `${c.value} ${c.label}`).join(", ")}`}
      className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-3 sm:gap-x-5 lg:gap-x-7"
    >
      {cells.map((cell, idx) => (
        <div key={cell.label} className="flex items-center gap-2.5 sm:gap-5 lg:gap-7">
          <FloatingUnit
            value={cell.value}
            label={cell.label}
            isAccent={cell.label === "Sec"}
          />
          {idx < cells.length - 1 ? (
            <span
              aria-hidden="true"
              className="bifrost-countdown-sep -mt-5 h-10 sm:-mt-6 sm:h-16 lg:h-20"
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
