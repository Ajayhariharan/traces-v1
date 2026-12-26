import { useEffect, useRef, useState } from "react";

/**
 * Zero-lag floating right-edge architectural scroll rail & interactive scrub thumb.
 * Updates thumb position via direct DOM transform inside rAF (no CSS transition lag).
 */
export function ScrollProgressBar() {
  const [scrollable, setScrollable] = useState(false);
  const [active, setActive] = useState(false);
  const [pctLabel, setPctLabel] = useState(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;

    const syncThumb = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll < 40) {
        setScrollable(false);
        return;
      }
      setScrollable(true);

      const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      const thumb = thumbRef.current;
      if (thumb) {
        thumb.style.height = `${(pct * 100).toFixed(1)}%`;
      }
      setPctLabel(Math.round(pct * 100));
    };

    const bumpActive = () => {
      setActive(true);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        if (!draggingRef.current) setActive(false);
      }, 950);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncThumb);
      bumpActive();
    };

    const ro = new ResizeObserver(() => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncThumb);
    });
    ro.observe(document.body);

    syncThumb();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (!scrollable) return null;

  const scrubToClientY = (clientY: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    setActive(true);
    scrubToClientY(e.clientY);

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      scrubToClientY(ev.clientY);
    };

    const onUp = () => {
      draggingRef.current = false;
      setActive(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => {
        if (!draggingRef.current) setActive(false);
      }}
      role="scrollbar"
      aria-label="Page scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pctLabel}
      className="fixed top-1/2 right-2 z-40 hidden h-[38vh] w-5 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-1.5 sm:flex md:right-3"
    >
      {/* Start marker (top of scrollbar) */}
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rotate-45 rounded-[2px] border transition-all duration-200 ${
          pctLabel <= 2
            ? "scale-110 border-[#FFF3C4] bg-[#FFD580] shadow-[0_0_10px_rgba(255,213,128,0.95)]"
            : "border-[#D4B074]/80 bg-[#D4B074]/70 shadow-[0_0_6px_rgba(212,176,116,0.5)]"
        }`}
      />

      {/* Sleek obsidian glass capsule rail */}
      <div
        ref={trackRef}
        className={`relative w-1.5 flex-1 overflow-hidden rounded-full bg-black/50 ring-1 ring-white/15 backdrop-blur-md transition-all duration-150 ${
          active ? "w-2 ring-[#D4B074]/45" : "w-1.5 opacity-80"
        }`}
      >
        {/* Progress fill bar from top to current scroll position */}
        <div
          ref={thumbRef}
          style={{
            height: "0%",
            background: "#D4B074",
            boxShadow: active
              ? "0 0 10px rgba(212, 176, 116, 0.85)"
              : "0 0 4px rgba(212, 176, 116, 0.45)",
          }}
          className="absolute inset-x-0 top-0 rounded-full will-change-[height]"
        />
      </div>

      {/* End marker (bottom of scrollbar) */}
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rotate-45 rounded-[2px] border transition-all duration-200 ${
          pctLabel >= 98
            ? "scale-110 border-[#FFF3C4] bg-[#FFD580] shadow-[0_0_10px_rgba(255,213,128,0.95)]"
            : "border-[#D4B074]/75 bg-[#D4B074]/30 shadow-[0_0_6px_rgba(212,176,116,0.35)]"
        }`}
      />
    </div>
  );
}
