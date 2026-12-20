import { type ReactNode, useEffect, useRef, useState } from "react";
import { BRAND } from "@/config/brand";

/**
 * Scroll-driven carved sandstone temple double doors.
 * Placed after Section 2 on the Welcome page:
 * - At progress = 0, both doors are open at the edges, revealing the Highlights section inside.
 * - As the user scrolls down, the two carved stone doors slide shut smoothly until they meet
 *   at the exact center with a glowing golden light seam and stone-floor reflection.
 */
export function TempleDoorReveal({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0); // 0 = wide open, 1 = fully closed

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress(clamped);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Slight ease-in-out so the stone doors feel heavy and monumental
  const eased =
    progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;

  // Start mostly open (showing 18% of each pillar edge) and slide shut to 0%
  const slidePct = (1 - eased) * 72; // 72% -> 0%
  const seamOpacity = Math.max(0, Math.min(1, (eased - 0.55) / 0.45));
  const captionOpacity = Math.max(0, Math.min(1, (eased - 0.72) / 0.25));

  return (
    <div ref={sectionRef} className="relative h-[220vh] w-full">
      <div className="sticky top-0 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#160f0b]">
        {/* Inner content visible between the closing temple doors */}
        <div
          className="relative z-10 flex h-full w-full items-center justify-center px-4 sm:px-8"
          style={{
            transform: `scale(${0.96 + eased * 0.04})`,
          }}
        >
          {children}
        </div>

        {/* Left Carved Sandstone Temple Door */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 overflow-hidden will-change-transform"
          style={{
            transform: `translate3d(-${slidePct}%, 0, 0)`,
            boxShadow: "18px 0 42px rgba(0, 0, 0, 0.75)",
          }}
        >
          <div
            className="h-full w-full bg-no-repeat"
            style={{
              backgroundImage: "url('/brand/temple-door.jpg')",
              backgroundSize: "200% 100%",
              backgroundPosition: "0% 50%",
            }}
          />
          {/* Subtle inner stone shadow edge along the seam */}
          <div
            className="absolute inset-y-0 right-0 w-10"
            style={{
              background:
                "linear-gradient(to left, rgba(255, 198, 92, 0.16) 0%, rgba(0,0,0,0.45) 35%, transparent 100%)",
            }}
          />
        </div>

        {/* Right Carved Sandstone Temple Door */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2 overflow-hidden will-change-transform"
          style={{
            transform: `translate3d(${slidePct}%, 0, 0)`,
            boxShadow: "-18px 0 42px rgba(0, 0, 0, 0.75)",
          }}
        >
          <div
            className="h-full w-full bg-no-repeat"
            style={{
              backgroundImage: "url('/brand/temple-door.jpg')",
              backgroundSize: "200% 100%",
              backgroundPosition: "100% 50%",
            }}
          />
          {/* Subtle inner stone shadow edge along the seam */}
          <div
            className="absolute inset-y-0 left-0 w-10"
            style={{
              background:
                "linear-gradient(to right, rgba(255, 198, 92, 0.16) 0%, rgba(0,0,0,0.45) 35%, transparent 100%)",
            }}
          />
        </div>

        {/* Glowing Golden Center Seam Light & Floor Reflection when doors meet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-150"
          style={{ opacity: seamOpacity }}
        >
          {/* Vertical golden beam right along x = 50% */}
          <div
            className="absolute inset-y-[10%] left-1/2 w-[5px] -translate-x-1/2 rounded-full"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,214,120,0.2) 0%, #FFF7D6 18%, #FFD166 50%, #FFF7D6 84%, #FFB703 100%)",
              boxShadow:
                "0 0 18px 6px rgba(255, 200, 87, 0.85), 0 0 46px 14px rgba(245, 158, 11, 0.5)",
            }}
          />
          {/* Warm golden light pool spilling onto the stone floor */}
          <div
            className="absolute bottom-[4%] left-1/2 h-[22%] w-[42%] -translate-x-1/2 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(ellipse at 50% 35%, rgba(255, 214, 102, 0.65) 0%, rgba(245, 158, 11, 0.25) 45%, transparent 78%)",
            }}
          />
        </div>

        {/* Classic Editorial Caption fading in on the shadowed left wall when closed */}
        <div
          aria-hidden={captionOpacity < 0.1}
          className="pointer-events-none absolute top-1/2 left-[5%] z-30 hidden max-w-[260px] -translate-y-1/2 text-left transition-opacity duration-200 md:block lg:left-[6%]"
          style={{ opacity: captionOpacity }}
        >
          <p className="font-mono-hud text-[10px] font-semibold tracking-[0.26em] text-[#F5DEB3]/85 uppercase">
            {BRAND.name} · Madurai
          </p>
          <h3 className="mt-3 font-display text-2xl leading-tight font-bold text-[#FAF0DC] drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] lg:text-3xl">
            Two days.
            <br />
            Nine clubs.
            <br />
            One arena.
          </h3>
          <p className="mt-4 font-mono-hud text-[10px] tracking-[0.22em] text-[#F5DEB3]/75 uppercase">
            Enter The Celebration
          </p>
        </div>
      </div>
    </div>
  );
}
