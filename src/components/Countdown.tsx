import { useEffect, useState } from "react";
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
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function Countdown({
  targetIso,
  endIso,
  liveLabel = `${BRAND.shortName} is live`,
  completedLabel = `${BRAND.name} Concluded`,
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
        style={{
          backgroundImage: "linear-gradient(135deg, #B3202F, #E39A2D 55%, #F5B642)",
        }}
        className={`keep-white inline-flex min-h-16 items-center gap-2.5 rounded-full px-6 py-3 font-display text-lg font-extrabold text-white shadow-sm ${className}`}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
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
      aria-label={`Countdown to ${BRAND.name}`}
      className={`inline-flex max-w-full flex-wrap items-center justify-center gap-2.5 sm:gap-3 ${className}`}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-strong)",
          }}
          className="relative flex min-w-[4rem] flex-col items-center overflow-hidden rounded-xl border px-3 pt-3.5 pb-2.5 shadow-sm sm:min-w-[5.5rem] sm:px-4 sm:pt-4 sm:pb-3"
        >
          <span
            aria-hidden="true"
            style={{
              backgroundImage:
                "linear-gradient(90deg, #7A1020 0%, #B3202F 28%, #E39A2D 62%, #F5B642 100%)",
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          />
          <span className="font-mono-hud text-2xl font-bold tabular-nums text-white sm:text-3xl">
            {cell.value}
          </span>
          <span className="mt-0.5 text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
}
