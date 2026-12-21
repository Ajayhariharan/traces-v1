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
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (track && thumb) {
        const travel = Math.max(0, track.clientHeight - thumb.clientHeight);
        thumb.style.transform = `translate3d(0, ${(pct * travel).toFixed(1)}px, 0)`;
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
      className="fixed top-1/2 right-2 z-40 hidden h-[38vh] w-5 -translate-y-1/2 cursor-pointer items-center justify-center sm:flex md:right-3"
    >
      {/* Sleek obsidian glass capsule rail */}
      <div
        ref={trackRef}
        className={`relative h-full overflow-hidden rounded-full bg-black/50 ring-1 ring-white/15 backdrop-blur-md transition-all duration-150 ${
          active ? "w-2 ring-[#D4B074]/45" : "w-1.5 opacity-80"
        }`}
      >
        {/* Instant 1:1 GPU-accelerated thumb pill (zero CSS transition lag) */}
        <div
          ref={thumbRef}
          style={{
            height: "20%",
            background:
              "linear-gradient(180deg, #FFF3CC 0%, #D4B074 52%, #6EE7B7 100%)",
            boxShadow: active
              ? "0 0 10px rgba(212, 176, 116, 0.85)"
              : "0 0 4px rgba(212, 176, 116, 0.45)",
          }}
          className="absolute inset-x-0 top-0 rounded-full will-change-transform"
        />
      </div>

      {/* Subtle percentage badge while actively scrolling/dragging */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-6 rounded-md border border-[#D4B074]/40 bg-[#071011]/90 px-1.5 py-0.5 font-mono-hud text-[9.5px] font-bold text-[#F2ECE1] shadow-md transition-opacity duration-150 ${
          active ? "opacity-100" : "opacity-0"
        }`}
      >
        {pctLabel}%
      </span>
    </div>
  );
}
