import type { ReactNode } from "react";

export interface MarqueeProps {
  children: ReactNode;
  className?: string;
}

/**
 * Smooth continuous horizontal marquee that pauses on hover/focus and collapses
 * cleanly to a static wrapped row under prefers-reduced-motion.
 */
export function Marquee({ children, className = "" }: MarqueeProps) {
  return (
    <div className={`group relative w-full overflow-hidden ${className}`}>
      <div className="animate-marquee flex w-max items-center gap-8 motion-reduce:w-full motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-4">
        <div className="flex shrink-0 items-center gap-8 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-4">
          {children}
        </div>
        <div
          aria-hidden="true"
          inert={true}
          className="flex shrink-0 items-center gap-8 motion-reduce:hidden"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
