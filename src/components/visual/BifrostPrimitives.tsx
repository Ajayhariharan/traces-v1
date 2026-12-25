import type { ReactNode } from "react";

export function BifrostPanel({
  children,
  className = "",
  corners = true,
}: {
  children: ReactNode;
  className?: string;
  corners?: boolean;
}) {
  return (
    <div className={`bifrost-hero-panel ${className}`}>
      {corners ? (
        <>
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--tr" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--bl" />
          <span aria-hidden="true" className="bifrost-corner bifrost-corner--br" />
        </>
      ) : null}
      {children}
    </div>
  );
}

export function BifrostDivider({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`bifrost-divider ${className}`} />;
}

export function BifrostBadge({
  children,
  tone = "cyan",
  className = "",
}: {
  children: ReactNode;
  tone?: "cyan" | "emerald" | "gold" | "silver" | "bronze";
  className?: string;
}) {
  return (
    <span className={`bifrost-badge bifrost-badge--${tone} ${className}`}>
      {children}
    </span>
  );
}
