import { useEffect, useRef, useState } from "react";

/**
 * Minimal floating right-edge scroll indicator & interactive scrub bar.
 * Tracks document scroll progress smoothly and supports click/drag to jump.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);
  const [scrollable, setScrollable] = useState(false);
  const [active, setActive] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll < 40) {
        setScrollable(false);
        setProgress(0);
        return;
      }
      setScrollable(true);
      const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setProgress(pct);
    };

    const bumpActive = () => {
      setActive(true);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        if (!draggingRef.current) setActive(false);
      }, 1100);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
      bumpActive();
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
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
      ref={trackRef}
      role="scrollbar"
      aria-label="Page scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onPointerDown={handlePointerDown}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => {
        if (!draggingRef.current) setActive(false);
      }}
      className="fixed top-1/2 right-2.5 z-40 hidden h-[34vh] w-3 -translate-y-1/2 cursor-pointer items-center justify-center sm:flex md:right-3.5"
    >
      {/* Hairline glass track */}
      <div
        className={`relative h-full rounded-full bg-white/15 transition-all duration-200 ${
          active ? "w-[4px] bg-white/25" : "w-[2.5px]"
        }`}
      >
        {/* Sliding luminous thumb pill */}
        <div
          style={{
            top: `${progress * 78}%`,
            height: "22%",
            background:
              "linear-gradient(180deg, #FFF7DC 0%, #D4B074 55%, #6EE7B7 100%)",
            boxShadow: active
              ? "0 0 12px rgba(212, 176, 116, 0.75)"
              : "0 0 6px rgba(255, 255, 255, 0.3)",
          }}
          className="absolute inset-x-0 rounded-full transition-[top,box-shadow] duration-75"
        />
      </div>
    </div>
  );
}
