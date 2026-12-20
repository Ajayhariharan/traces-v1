import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, .cursor-pointer';

const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

/**
 * Lightweight golden & electric-blue touch lightning ripple for touch-only devices.
 * Automatically disabled on fine-pointer desktops (preserving CustomCursor untouched)
 * and under prefers-reduced-motion. Distinguishes intentional taps from scrolls/drags.
 */
export function TouchRipple() {
  const [enabled, setEnabled] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(hover: none) and (pointer: coarse)");
    const sync = () => setEnabled(coarse.matches && !reduced.matches);
    sync();
    coarse.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    return () => {
      coarse.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let startX = 0;
    let startY = 0;
    let pointerId: number | null = null;
    let eligible = false;
    let seq = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const target = e.target as HTMLElement | null;
      if (!target || target.closest(TEXT_INPUT_SELECTOR)) {
        eligible = false;
        return;
      }
      if (!target.closest(INTERACTIVE_SELECTOR)) {
        eligible = false;
        return;
      }
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      eligible = true;
    };

    const onMove = (e: PointerEvent) => {
      if (!eligible || e.pointerId !== pointerId) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        eligible = false;
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!eligible || e.pointerId !== pointerId) return;
      eligible = false;
      pointerId = null;
      const id = ++seq;
      const rx = e.clientX;
      const ry = e.clientY;
      setRipples((prev) => [...prev.slice(-3), { id, x: rx, y: ry }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 340);
    };

    const onCancel = () => {
      eligible = false;
      pointerId = null;
    };

    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointercancel", onCancel, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
    };
  }, [enabled]);

  if (!enabled || ripples.length === 0 || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2147483000] overflow-hidden"
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{ left: r.x, top: r.y }}
          className="thor-touch-ripple"
        >
          <span className="thor-touch-ripple__ring" />
          <svg
            viewBox="-36 -36 72 72"
            fill="none"
            className="thor-touch-ripple__bolts"
          >
            <path
              d="M 0 0 L -8 -14 L -4 -17 L -14 -28"
              stroke="#7DEBFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 0 0 L 12 -9 L 17 -6 L 26 -16"
              stroke="#FFD166"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 0 0 L 4 14 L -2 18 L 6 28"
              stroke="#7DEBFF"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      ))}
    </div>,
    document.body
  );
}
