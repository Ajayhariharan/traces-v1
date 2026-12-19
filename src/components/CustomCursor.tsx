import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SharedPointer } from "./LightingCursor";

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .cursor-pointer, article.hud-panel';

export function CustomCursor({ pointerRef }: { pointerRef?: MutableRefObject<SharedPointer> }) {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const initial = pointerRef?.current;
    let mouseX = initial?.active ? initial.x : -100;
    let mouseY = initial?.active ? initial.y : -100;
    let ringX = mouseX;
    let ringY = mouseY;
    let lastRingX = -9999;
    let lastRingY = -9999;
    let dotDirty = Boolean(initial?.active);
    let visible = false;
    let rafId: number | null = null;

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      const opacity = next ? "1" : "0";
      dot.style.opacity = opacity;
      ring.style.opacity = opacity;
    };

    if (initial?.active) {
      setVisible(true);
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      dotDirty = false;
    }

    const updateCursorRing = () => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      if (dotDirty) {
        dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
        dotDirty = false;
      }

      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.22;
      ringY += dy * 0.22;

      if (Math.abs(ringX - lastRingX) > 0.15 || Math.abs(ringY - lastRingY) > 0.15) {
        ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        lastRingX = ringX;
        lastRingY = ringY;
      }

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || dotDirty) {
        rafId = window.requestAnimationFrame(updateCursorRing);
      } else {
        rafId = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") {
        setVisible(false);
        return;
      }
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        ringX = mouseX;
        ringY = mouseY;
        lastRingX = -9999;
        lastRingY = -9999;
        setVisible(true);
      }
      dotDirty = true;
      if (rafId === null && !document.hidden) {
        rafId = window.requestAnimationFrame(updateCursorRing);
      }
    };

    const onMouseLeave = () => {
      setVisible(false);
      ring.classList.remove("active");
    };

    const onMouseOver = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(INTERACTIVE_SELECTOR)) {
        ring.classList.add("active");
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(INTERACTIVE_SELECTOR)) return;
      if (e.relatedTarget instanceof Element && e.relatedTarget.closest(INTERACTIVE_SELECTOR)) {
        return;
      }
      ring.classList.remove("active");
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled, pointerRef]);

  if (!enabled || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div ref={dotRef} aria-hidden="true" className="custom-cursor-dot" />
      <div ref={ringRef} aria-hidden="true" className="custom-cursor-ring" />
    </>,
    document.body
  );
}
