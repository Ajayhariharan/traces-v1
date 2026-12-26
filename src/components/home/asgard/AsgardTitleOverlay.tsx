/**
 * THE ASCENSION OF ASGARD — Unified "IT'S TCE FEST" title that rises from
 * behind the TCE Admin building silhouette as the user scrolls down, then
 * catches a single continuous diagonal metallic shine sweep above the dome.
 */
export interface AsgardTitleRefs {
  assembledWrap: HTMLDivElement | null;
  shineOverlay: HTMLDivElement | null;
}

export function AsgardTitleOverlay({
  refsObj,
}: {
  refsObj: React.MutableRefObject<AsgardTitleRefs>;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <h2 className="sr-only">IT&apos;S TCE FEST</h2>

      {/* Unified title placed behind the foreground building silhouette so it rises from behind the dome */}
      <div
        ref={(el) => {
          refsObj.current.assembledWrap = el;
        }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[5.5%] flex items-center justify-center will-change-transform"
        style={{ opacity: 0 }}
      >
        <div className="relative inline-block">
          <div
            className="asgard-gold-text text-center whitespace-nowrap"
            style={{ fontSize: "clamp(1.38rem, 5.4vw, 5.6rem)" }}
          >
            IT&apos;S TCE FEST
          </div>
          <div
            ref={(el) => {
              refsObj.current.shineOverlay = el;
            }}
            className="asgard-shine-text pointer-events-none absolute inset-0 text-center whitespace-nowrap"
            style={{ fontSize: "clamp(1.38rem, 5.4vw, 5.6rem)" }}
          >
            IT&apos;S TCE FEST
          </div>
        </div>
      </div>
    </div>
  );
}
