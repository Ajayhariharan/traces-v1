/**
 * THE ASCENSION OF ASGARD — Three independently animated title groups:
 * - IT'S (emerges from left terrace behind the 42.4% roofline mask)
 * - FEST (emerges from right terrace behind the 42.4% roofline mask)
 * - TCE  (materialises above the dome tip from golden outline -> metallic fill)
 *
 * All three assemble in Phase 05 cleanly ABOVE the dome tip with a single
 * continuous diagonal metallic shine sweep.
 */
export interface AsgardTitleRefs {
  itsGroup: HTMLDivElement | null;
  itsLetters: HTMLSpanElement[];
  festGroup: HTMLDivElement | null;
  festLetters: HTMLSpanElement[];
  tceGroup: HTMLDivElement | null;
  tceOutline: HTMLSpanElement | null;
  tceFill: HTMLSpanElement | null;
  assembledWrap: HTMLDivElement | null;
  shineOverlay: HTMLDivElement | null;
}

const ITS_CHARS = ["I", "T", "’", "S"];
const FEST_CHARS = ["F", "E", "S", "T"];

export function AsgardTitleOverlay({
  refsObj,
}: {
  refsObj: React.MutableRefObject<AsgardTitleRefs>;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[22] select-none">
      {/* Single accessible heading for screen readers */}
      <h2 className="sr-only">IT&apos;S TCE FEST</h2>

      {/* TERRACE-MASKED LAYER (Phase 02 emergence): clipped strictly at the building terrace line (54.2% = 510/941)
          so IT'S and FEST physically rise out from behind the left and right terraces without ever
          overlapping windows, pillars, or the central dome. */}
      <div
        aria-hidden="true"
        className="asgard-perspective-stage pointer-events-none absolute inset-x-0 top-0 h-[54.2%] overflow-hidden"
      >
        {/* Left Word Group: IT'S */}
        <div
          ref={(el) => { refsObj.current.itsGroup = el; }}
          className="asgard-word-group absolute flex items-end justify-end"
          style={{
            left: "8%",
            width: "29%",
            bottom: "10%",
            fontSize: "clamp(1.38rem, 6.2vw, 6.6rem)",
          }}
        >
          <span className="inline-flex">
            {ITS_CHARS.map((ch, i) => (
              <span
                key={`its-${i}`}
                ref={(el) => { if (el) refsObj.current.itsLetters[i] = el; }}
                className="asgard-gold-text asgard-letter"
              >
                {ch}
              </span>
            ))}
          </span>
        </div>

        {/* Right Word Group: FEST */}
        <div
          ref={(el) => { refsObj.current.festGroup = el; }}
          className="asgard-word-group absolute flex items-end justify-start"
          style={{
            right: "8%",
            width: "29%",
            bottom: "10%",
            fontSize: "clamp(1.38rem, 6.2vw, 6.6rem)",
          }}
        >
          <span className="inline-flex">
            {FEST_CHARS.map((ch, i) => (
              <span
                key={`fest-${i}`}
                ref={(el) => { if (el) refsObj.current.festLetters[i] = el; }}
                className="asgard-gold-text asgard-letter"
              >
                {ch}
              </span>
            ))}
          </span>
        </div>
      </div>

      {/* SKY LAYER (Phase 04 & 05): strictly ABOVE the pulled-back dome finial tip (~24% viewport height) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center justify-start pt-[clamp(18px,6.5vh,68px)]"
      >
        {/* Central Word Group: TCE (outline -> bottom-to-top metallic fill reveal) */}
        <div
          ref={(el) => { refsObj.current.tceGroup = el; }}
          className="asgard-word-group relative inline-flex items-center justify-center"
          style={{ fontSize: "clamp(1.38rem, 6.2vw, 6.6rem)" }}
        >
          <span
            ref={(el) => { refsObj.current.tceOutline = el; }}
            className="asgard-gold-outline"
          >
            TCE
          </span>
          <span
            ref={(el) => { refsObj.current.tceFill = el; }}
            className="asgard-gold-text absolute inset-0 flex items-center justify-center"
          >
            TCE
          </span>
        </div>
      </div>

      {/* SINGLE ASSEMBLED TITLE + METALLIC SHINE SWEEP (Phase 05): exact shared baseline above dome tip */}
      <div
        ref={(el) => { refsObj.current.assembledWrap = el; }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center pt-[clamp(18px,6.5vh,68px)]"
        style={{ opacity: 0 }}
      >
        <div className="relative inline-block">
          <div
            className="asgard-gold-text text-center"
            style={{ fontSize: "clamp(1.38rem, 6.2vw, 6.6rem)" }}
          >
            IT&apos;S TCE FEST
          </div>
          <div
            ref={(el) => { refsObj.current.shineOverlay = el; }}
            className="asgard-shine-text pointer-events-none absolute inset-0 text-center"
            style={{ fontSize: "clamp(1.38rem, 6.2vw, 6.6rem)" }}
          >
            IT&apos;S TCE FEST
          </div>
        </div>
      </div>
    </div>
  );
}
