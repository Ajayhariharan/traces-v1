import { useRef } from "react";

interface WorthinessHoldButtonProps {
  chargeProgress: number; // 0..1
  charging: boolean;
  disabled: boolean;
  onHoldStart: () => void;
  onHoldCancel: () => void;
  onSkipHold: () => void;
}

const RING_R = 21;
const RING_CIRC = 2 * Math.PI * RING_R;

/**
 * Ceremonial cut-corner hold-to-summon button with custom fingerprint SVG
 * and clockwise circular progress ring. Supports mouse, touch, stylus, and
 * keyboard Space/Enter with pointer capture and accessible single-tap bypass.
 */
export function WorthinessHoldButton({
  chargeProgress,
  charging,
  disabled,
  onHoldStart,
  onHoldCancel,
  onSkipHold,
}: WorthinessHoldButtonProps) {
  const activePointerIdRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    // Left mouse button or primary touch/pen only
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on older browsers
    }
    onHoldStart();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Generous touch tolerance so thumb wobble doesn't cancel prematurely
    const pad = e.pointerType === "touch" ? 42 : 24;
    if (
      e.clientX < rect.left - pad ||
      e.clientX > rect.right + pad ||
      e.clientY < rect.top - pad ||
      e.clientY > rect.bottom + pad
    ) {
      activePointerIdRef.current = null;
      onHoldCancel();
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    onHoldCancel();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.repeat) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      onHoldStart();
    } else if (e.key === "Escape") {
      onHoldCancel();
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      onHoldCancel();
    }
  };

  const ringOffset = RING_CIRC * (1 - chargeProgress);

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hold to summon the thunder and enter TRACES'27"
        aria-describedby="worthiness-hold-hint"
        className="worthiness-hold-btn"
      >
        {/* Progressive gold/electric-blue fill sweeping left-to-right */}
        <span
          aria-hidden="true"
          className="worthiness-hold-btn__fill"
          style={{ transform: `scaleX(${chargeProgress})` }}
        />

        {/* Custom Fingerprint SVG + clockwise circular progress ring */}
        <span className="relative z-10 inline-flex h-12 w-12 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <circle
              cx="24"
              cy="24"
              r={RING_R}
              stroke="rgba(231, 188, 104, 0.32)"
              strokeWidth="1.4"
            />
            <circle
              cx="24"
              cy="24"
              r={RING_R}
              stroke={chargeProgress > 0.72 ? "#82E9FF" : "#FFE5A1"}
              strokeWidth="2.2"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={ringOffset}
              strokeLinecap="round"
              transform="rotate(-90 24 24)"
            />
          </svg>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={`h-6 w-6 ${charging ? "" : "worthiness-fp-idle"}`}
          >
            <path
              d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"
              stroke={chargeProgress > 0.15 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M14 13.12c0 2.38 0 6.38-1 8.88"
              stroke={chargeProgress > 0.35 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M17.29 21.02c.12-.6.43-2.3.5-3.02"
              stroke={chargeProgress > 0.55 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M2 12a10 10 0 0 1 18-6"
              stroke={chargeProgress > 0.75 ? "#82E9FF" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M2 16h.01"
              stroke="#E7BC68"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M21.8 16c.2-2 .131-5.354 0-6"
              stroke={chargeProgress > 0.65 ? "#82E9FF" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"
              stroke={chargeProgress > 0.25 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M8.65 22c.21-.66.45-1.32.57-2"
              stroke={chargeProgress > 0.45 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M9 6.8a6 6 0 0 1 9 5.2v2"
              stroke={chargeProgress > 0.5 ? "#FFE5A1" : "#E7BC68"}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </span>

        <span className="worthiness-hold-btn__label">
          {charging
            ? chargeProgress > 0.85
              ? "Awakening the Odinforce..."
              : `Summoning · ${Math.round(chargeProgress * 100)}%`
            : "Hold to Summon the Thunder"}
        </span>
      </button>

      {/* Accessible single-action alternative */}
      <button
        id="worthiness-hold-hint"
        type="button"
        disabled={disabled}
        onClick={onSkipHold}
        className="cursor-pointer bg-transparent font-mono-hud text-[10px] tracking-[0.22em] text-[#D8CAA8]/65 uppercase underline-offset-4 transition-colors hover:text-[#FFE5A1] hover:underline focus-visible:text-[#82E9FF] focus-visible:outline-none"
      >
        Enter without holding
      </button>
    </div>
  );
}
