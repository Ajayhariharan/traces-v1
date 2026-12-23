import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUp, ChevronDown } from "lucide-react";
import { MortalsFxCanvas, type MortalsFxController } from "./MortalsFxCanvas";

gsap.registerPlugin(ScrollTrigger);

/**
 * TRACES'27 — THE MORTALS BEHIND THE MYTH (AJAY × GOKUL) — V2
 * Preserves the exact fixed ScrollTrigger ordering (`ready` gate + `refreshPriority: 0` + `ScrollTrigger.sort()`).
 *
 * Key upgrades:
 * - True 3-column CSS Grid locks "×" mathematically to exact 50% viewport center
 * - Photorealistic rear-facing Norse Thunder Guardian grounded at bottom-center
 *   with both hands physically gripping the glowing blue hammer (left) & gold axe (right)
 * - Real alpha-transparent original cutouts (ajay-cutout.png & gokul-cutout.png)
 *   pre-normalized to matching 4:5 chest-up framing & aligned eye heights
 * - Lightning canvas rendered strictly BEHIND portraits (z-[18] < z-[22])
 * - Each creator name locked directly beneath the corresponding face
 */
export function MortalsCredits({
  ready = true,
  onBackToTop,
}: {
  ready?: boolean;
  onBackToTop?: () => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const inviteRef = useRef<HTMLDivElement | null>(null);
  const introTitleRef = useRef<HTMLDivElement | null>(null);
  const namesIntroRef = useRef<HTMLDivElement | null>(null);
  const ajayIntroRef = useRef<HTMLSpanElement | null>(null);
  const gokulIntroRef = useRef<HTMLSpanElement | null>(null);
  const xIntroRef = useRef<HTMLSpanElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const guardianRef = useRef<HTMLDivElement | null>(null);
  const guardianShadowRef = useRef<HTMLDivElement | null>(null);
  const ajayColRef = useRef<HTMLDivElement | null>(null);
  const ajayPortraitRef = useRef<HTMLDivElement | null>(null);
  const ajayNameRef = useRef<HTMLDivElement | null>(null);
  const gokulColRef = useRef<HTMLDivElement | null>(null);
  const gokulPortraitRef = useRef<HTMLDivElement | null>(null);
  const gokulNameRef = useRef<HTMLDivElement | null>(null);
  const finalHeaderRef = useRef<HTMLDivElement | null>(null);
  const finalXRef = useRef<HTMLSpanElement | null>(null);
  const backBtnRef = useRef<HTMLButtonElement | null>(null);
  const fxRef = useRef<MortalsFxController | null>(null);

  const [bgFailed, setBgFailed] = useState(false);
  const [litCreator, setLitCreator] = useState<"ajay" | "gokul" | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || !ready) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const ctx = gsap.context(() => {
      // Initial state — pure black anticipation
      gsap.set(arenaRef.current, { opacity: 0, scale: 1.05 });
      gsap.set(inviteRef.current, { opacity: 1, y: 0 });
      gsap.set(introTitleRef.current, { opacity: 0, scale: 0.48, y: 40 });
      gsap.set(namesIntroRef.current, { opacity: 0 });
      gsap.set(ajayIntroRef.current, { x: -72, opacity: 0 });
      gsap.set(gokulIntroRef.current, { x: 72, opacity: 0 });
      gsap.set(xIntroRef.current, { scale: 0.3, opacity: 0 });
      gsap.set(beamRef.current, { opacity: 0, scaleY: 0 });
      gsap.set(guardianRef.current, { yPercent: -115, scale: 1.04, opacity: 0 });
      gsap.set(guardianShadowRef.current, { opacity: 0, scale: 0.65 });
      gsap.set(ajayPortraitRef.current, {
        opacity: 0,
        clipPath: "inset(0 0 0 100%)",
        scale: 0.94,
        y: 18,
      });
      gsap.set(gokulPortraitRef.current, {
        opacity: 0,
        clipPath: "inset(0 100% 0 0)",
        scale: 0.94,
        y: 18,
      });
      gsap.set(ajayNameRef.current, { opacity: 0, y: 14 });
      gsap.set(gokulNameRef.current, { opacity: 0, y: 14 });
      gsap.set(finalHeaderRef.current, { opacity: 0, y: -14 });
      gsap.set(finalXRef.current, { opacity: 0, scale: 0.4 });
      gsap.set(backBtnRef.current, { opacity: 0, y: 12 });

      // Project real weapon head coordinates on the guardian plate (hammer left ~19%,43%; axe right ~83%,45%)
      // Target portrait INNER SHOULDER edge (never across Ajay's or Gokul's face!)
      const projectAnchors = () => {
        const sr = stage.getBoundingClientRect();
        const gr = guardianRef.current?.getBoundingClientRect();
        const hammerX = gr ? gr.left - sr.left + gr.width * 0.19 : sr.width * 0.38;
        const hammerY = gr ? gr.top - sr.top + gr.height * 0.43 : sr.height * 0.56;
        const axeX = gr ? gr.left - sr.left + gr.width * 0.83 : sr.width * 0.62;
        const axeY = gr ? gr.top - sr.top + gr.height * 0.45 : sr.height * 0.57;

        const ajr = ajayPortraitRef.current?.getBoundingClientRect();
        const gkr = gokulPortraitRef.current?.getBoundingClientRect();
        // Aim lightning at inner lower shoulder boundary (well clear of both faces!)
        const ajayX = ajr ? ajr.left - sr.left + ajr.width * 0.72 : sr.width * 0.24;
        const ajayY = ajr ? ajr.top - sr.top + ajr.height * 0.68 : sr.height * 0.64;
        const gokulX = gkr ? gkr.left - sr.left + gkr.width * 0.28 : sr.width * 0.76;
        const gokulY = gkr ? gkr.top - sr.top + gkr.height * 0.68 : sr.height * 0.64;

        return { hammerX, hammerY, axeX, axeY, ajayX, ajayY, gokulX, gokulY };
      };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "traces-mortals-credits",
          trigger: section,
          pin: stage,
          start: "top top",
          end: () =>
            "+=" + Math.round(window.innerHeight * (window.innerWidth < 768 ? 4.4 : 5.2)),
          scrub: true,
          pinSpacing: true,
          refreshPriority: 0,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            fxRef.current?.setProgress(self.progress, projectAnchors());
          },
        },
      });

      tl.addLabel("invitation", 0)
        .addLabel("mortalsTitle", 0.05)
        .addLabel("creatorNames", 0.2)
        .addLabel("darkness", 0.3)
        .addLabel("guardianLanding", 0.35)
        .addLabel("ajayReveal", 0.5)
        .addLabel("gokulReveal", 0.68)
        .addLabel("finalFormation", 0.86)
        .addLabel("interactiveCredits", 0.95)
        .addLabel("complete", 1);

      // Phase 01 (0.00 -> 0.05): Hidden invitation rises & fades away
      tl.to(inviteRef.current, { opacity: 0, y: -24, duration: 0.05, ease: "power1.in" }, 0.0)
        // Phase 02 (0.05 -> 0.20): THE MORTALS BEHIND THE MYTH scales toward viewer & dissolves
        .to(
          introTitleRef.current,
          { opacity: 1, scale: 1, y: 0, duration: 0.08, ease: "power2.out" },
          0.055
        )
        .to({}, { duration: 0.03 }, 0.135)
        .to(
          introTitleRef.current,
          { opacity: 0, scale: 1.52, duration: 0.04, ease: "power2.in" },
          0.16
        )
        // Phase 03 (0.20 -> 0.30): Exact grid-centered AJAY x GOKUL
        .to(namesIntroRef.current, { opacity: 1, duration: 0.02 }, 0.2)
        .to(ajayIntroRef.current, { x: 0, opacity: 1, duration: 0.045, ease: "power2.out" }, 0.205)
        .to(gokulIntroRef.current, { x: 0, opacity: 1, duration: 0.045, ease: "power2.out" }, 0.205)
        .to(xIntroRef.current, { scale: 1, opacity: 1, duration: 0.03, ease: "power2.out" }, 0.245)
        .to(namesIntroRef.current, { opacity: 0, duration: 0.025, ease: "power1.in" }, 0.278)
        // Phase 04 (0.30 -> 0.35): Pure #000000 anticipation beat
        .to(beamRef.current, { opacity: 0.68, scaleY: 1, duration: 0.04, ease: "power2.out" }, 0.34)
        // Phase 05 (0.35 -> 0.50): STRICT 90-degree vertical descent onto volcanic stone ledge
        .to(arenaRef.current, { opacity: 0.9, scale: 1.0, duration: 0.12, ease: "power1.out" }, 0.36)
        .to(guardianRef.current, { opacity: 1, duration: 0.025 }, 0.355)
        .to(guardianRef.current, { yPercent: 0, duration: 0.075, ease: "power3.in" }, 0.355)
        // Impact compression & grounded shadow lock
        .to(guardianShadowRef.current, { opacity: 0.95, scale: 1, duration: 0.03 }, 0.425)
        .to(guardianRef.current, { scaleY: 0.94, scaleX: 1.03, duration: 0.02, ease: "power2.out" }, 0.43)
        .to(beamRef.current, { opacity: 0, duration: 0.05 }, 0.435)
        // Standing recovery
        .to(guardianRef.current, { scaleY: 1, scaleX: 1, scale: 1, duration: 0.045, ease: "power2.out" }, 0.45)
        // Phase 06 (0.50 -> 0.68): Blue hammer thunder -> real alpha-transparent AJAY cutout materialises
        .to(
          ajayPortraitRef.current,
          { opacity: 1, clipPath: "inset(0 0 0 0%)", scale: 1, y: 0, duration: 0.09, ease: "power2.out" },
          0.56
        )
        .to(ajayNameRef.current, { opacity: 1, y: 0, duration: 0.045, ease: "power2.out" }, 0.62)
        // Phase 07 (0.68 -> 0.86): Golden axe Odinforce -> real alpha-transparent GOKUL cutout materialises
        .to(
          gokulPortraitRef.current,
          { opacity: 1, clipPath: "inset(0 0 0 0%)", scale: 1, y: 0, duration: 0.09, ease: "power2.out" },
          0.74
        )
        .to(gokulNameRef.current, { opacity: 1, y: 0, duration: 0.045, ease: "power2.out" }, 0.8)
        // Phase 08 (0.86 -> 0.95): Final formation — guardian settles slightly darker, branding & × lock in
        .to(arenaRef.current, { opacity: 1, scale: 0.99, duration: 0.07, ease: "power1.inOut" }, 0.86)
        .to(guardianRef.current, { opacity: 0.78, scale: 0.94, duration: 0.07, ease: "power1.inOut" }, 0.86)
        .to(finalHeaderRef.current, { opacity: 1, y: 0, duration: 0.055, ease: "power2.out" }, 0.88)
        .to(finalXRef.current, { opacity: 1, scale: 1, duration: 0.04, ease: "power2.out" }, 0.89)
        .to(backBtnRef.current, { opacity: 1, y: 0, duration: 0.045, ease: "power2.out" }, 0.91)
        // Phase 09 (0.95 -> 1.00): Interactive stable hold
        .to({}, { duration: 0.05 }, 0.95);

      tl.duration(1);
    }, sectionRef);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, [reducedMotion, ready]);

  const handleTopClick = () => {
    if (onBackToTop) onBackToTop();
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section
      ref={sectionRef}
      id="mortals-credits"
      aria-label="The Mortals Behind the Myth — Ajay × Gokul"
      className="mortals-section"
    >
      <div ref={stageRef} className="mortals-stage">
        {/* Dual-realm volcanic storm arena backdrop */}
        <div
          ref={arenaRef}
          className="mortals-arena-bg"
          style={reducedMotion ? { opacity: 1 } : undefined}
          aria-hidden="true"
        >
          {!bgFailed ? (
            <img
              src="/assets/creators/arena-backdrop.jpg"
              alt=""
              draggable={false}
              loading="lazy"
              onError={() => setBgFailed(true)}
              className="mortals-arena-img"
            />
          ) : (
            <div className="mortals-arena-fallback" />
          )}
          <div className="mortals-arena-vignette" />
        </div>

        {/* Vertical landing beam at exact 50% horizontal center */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 z-[12] h-[94%] w-16 -translate-x-1/2 origin-top"
          style={{
            background:
              "linear-gradient(180deg, rgba(241,252,255,0.8) 0%, rgba(138,231,255,0.3) 40%, rgba(255,217,120,0.22) 72%, transparent 100%)",
            filter: "blur(6px)",
            opacity: reducedMotion ? 0 : undefined,
          }}
        />

        {/* Phase 01: Hidden Invitation */}
        {!reducedMotion ? (
          <div
            ref={inviteRef}
            className="pointer-events-none absolute inset-x-0 top-1/2 z-[28] flex -translate-y-1/2 flex-col items-center gap-3 px-6 text-center"
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#E8CB91]/70 sm:w-14" />
              <p className="font-mono-hud text-[11px] font-semibold tracking-[0.34em] text-[#E8CB91] uppercase">
                Every Myth Has Its Makers
              </p>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#E8CB91]/70 sm:w-14" />
            </div>
            <p className="font-display text-xs tracking-[0.22em] text-[#BCC6CD]/80 uppercase">
              Scroll to reveal the creators
            </p>
            <ChevronDown className="h-4 w-4 animate-bounce text-[#FFD978]" aria-hidden="true" />
          </div>
        ) : null}

        {/* Phase 02: "THE MORTALS BEHIND THE MYTH" zoom-through intro */}
        {!reducedMotion ? (
          <div
            ref={introTitleRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 z-[29] -translate-y-1/2 px-6 text-center will-change-transform"
          >
            <p
              className="mortals-title-ivory mx-auto max-w-5xl"
              style={{ fontSize: "clamp(1.7rem, 5.2vw, 5.2rem)", lineHeight: 1.12 }}
            >
              The Mortals Behind the Myth
            </p>
          </div>
        ) : null}

        {/* Phase 03: True 3-column CSS Grid locks "×" mathematically to EXACT 50% viewport center */}
        {!reducedMotion ? (
          <div ref={namesIntroRef} aria-hidden="true" className="mortals-names-grid">
            <div className="mortals-names-grid__ajay">
              <span
                ref={ajayIntroRef}
                className="mortals-name-ajay inline-block"
                style={{ fontSize: "clamp(2rem, 6vw, 5.4rem)", lineHeight: 1 }}
              >
                Ajay
              </span>
            </div>
            <div className="mortals-names-grid__cross">
              <span
                ref={xIntroRef}
                className="inline-block font-sans text-2xl font-light text-[#FFD978] sm:text-5xl"
                style={{ textShadow: "0 0 20px rgba(255, 217, 120, 0.85)" }}
              >
                ×
              </span>
            </div>
            <div className="mortals-names-grid__gokul">
              <span
                ref={gokulIntroRef}
                className="mortals-name-gokul inline-block"
                style={{ fontSize: "clamp(2rem, 6vw, 5.4rem)", lineHeight: 1 }}
              >
                Gokul
              </span>
            </div>
          </div>
        ) : null}

        {/* Grounded contact shadow beneath the boots */}
        <div
          ref={guardianShadowRef}
          className="mortals-guardian-shadow"
          style={reducedMotion ? { opacity: 0.9 } : undefined}
          aria-hidden="true"
        />

        {/* Photorealistic Rear-Facing Norse Thunder Guardian (dual weapons physically gripped!) */}
        <div
          ref={guardianRef}
          className="mortals-guardian-wrap"
          style={reducedMotion ? { opacity: 0.78 } : undefined}
          aria-hidden="true"
        >
          <img
            src="/assets/creators/guardian-back.jpg"
            alt=""
            draggable={false}
            loading="lazy"
            className="mortals-guardian-img"
          />
        </div>

        {/* Dual-Identity Procedural Lightning & Particles Canvas — strictly BEHIND portraits (z-[18]) */}
        <MortalsFxCanvas controllerRef={fxRef} />

        {/* LEFT CREATOR: AJAY (alpha-transparent cutout + name locked directly beneath face) */}
        <div
          ref={ajayColRef}
          onMouseEnter={() => setLitCreator("ajay")}
          onMouseLeave={() => setLitCreator(null)}
          onClick={() => setLitCreator((c) => (c === "ajay" ? null : "ajay"))}
          className={`mortals-creator-col mortals-creator-col--ajay ${litCreator === "ajay" ? "mortals-creator-col--lit" : ""}`}
        >
          <div
            ref={ajayPortraitRef}
            className="mortals-portrait"
            style={reducedMotion ? { opacity: 1, clipPath: "none" } : undefined}
          >
            <div className="mortals-portrait__aura mortals-portrait__aura--ajay" aria-hidden="true" />
            <img
              src="/assets/creators/ajay-cutout.png"
              alt="Ajay — TRACES'27 website creator"
              loading="lazy"
              draggable={false}
              className="mortals-portrait__img"
            />
          </div>
          <div
            ref={ajayNameRef}
            className="mt-1 flex flex-col items-center"
            style={reducedMotion ? { opacity: 1 } : undefined}
          >
            <span
              className="mortals-name-ajay"
              style={{ fontSize: "clamp(1.65rem, 4.4vw, 4rem)", lineHeight: 1 }}
            >
              Ajay
            </span>
            <span className="mortals-underline-blue mt-1.5 w-[min(140px,80%)]" aria-hidden="true" />
          </div>
        </div>

        {/* RIGHT CREATOR: GOKUL (alpha-transparent cutout + name locked directly beneath face) */}
        <div
          ref={gokulColRef}
          onMouseEnter={() => setLitCreator("gokul")}
          onMouseLeave={() => setLitCreator(null)}
          onClick={() => setLitCreator((c) => (c === "gokul" ? null : "gokul"))}
          className={`mortals-creator-col mortals-creator-col--gokul ${litCreator === "gokul" ? "mortals-creator-col--lit" : ""}`}
        >
          <div
            ref={gokulPortraitRef}
            className="mortals-portrait"
            style={reducedMotion ? { opacity: 1, clipPath: "none" } : undefined}
          >
            <div className="mortals-portrait__aura mortals-portrait__aura--gokul" aria-hidden="true" />
            <img
              src="/assets/creators/gokul-cutout.png"
              alt="Gokul — TRACES'27 website creator"
              loading="lazy"
              draggable={false}
              className="mortals-portrait__img"
            />
          </div>
          <div
            ref={gokulNameRef}
            className="mt-1 flex flex-col items-center"
            style={reducedMotion ? { opacity: 1 } : undefined}
          >
            <span
              className="mortals-name-gokul"
              style={{ fontSize: "clamp(1.65rem, 4.4vw, 4rem)", lineHeight: 1 }}
            >
              Gokul
            </span>
            <span className="mortals-underline-gold mt-1.5 w-[min(140px,80%)]" aria-hidden="true" />
          </div>
        </div>

        {/* Centered golden × symbol between both creator columns */}
        <span
          ref={finalXRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[max(4.8rem,calc(env(safe-area-inset-bottom,0px)+4.1rem))] left-1/2 z-[26] -translate-x-1/2 font-sans text-xl font-light text-[#FFD978] sm:bottom-[4.8rem] sm:text-4xl"
          style={{
            textShadow: "0 0 18px rgba(255, 217, 120, 0.85)",
            opacity: reducedMotion ? 1 : undefined,
          }}
        >
          ×
        </span>

        {/* Final Header: TRACES'27 + THE MORTALS BEHIND THE MYTH */}
        <div
          ref={finalHeaderRef}
          className="pointer-events-none absolute inset-x-0 top-[max(1.25rem,calc(env(safe-area-inset-top)+0.75rem))] z-[30] flex flex-col items-center px-4 text-center sm:top-[5%]"
          style={reducedMotion ? { opacity: 1 } : undefined}
        >
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#F5BE54]/80 sm:w-14" />
            <span className="font-display text-[11px] font-bold tracking-[0.34em] text-[#E8CB91] uppercase sm:text-xs">
              TRACES&rsquo;27
            </span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#F5BE54]/80 sm:w-14" />
          </div>
          <h2
            className="mortals-title-ivory mt-2"
            style={{ fontSize: "clamp(1.25rem, 2.8vw, 3.2rem)" }}
          >
            The Mortals Behind the Myth
          </h2>
        </div>

        {/* Discreet Back to Beginning Control */}
        <button
          ref={backBtnRef}
          type="button"
          onClick={handleTopClick}
          className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[32] inline-flex -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full border border-[#E8CB91]/35 bg-black/65 px-4 py-1.5 font-mono-hud text-[10px] font-semibold tracking-[0.2em] text-[#E8CB91] uppercase transition-colors hover:border-[#FFD978] hover:text-[#FFF7DD] sm:bottom-5"
          style={reducedMotion ? { opacity: 1 } : undefined}
        >
          <span>Back to the Beginning</span>
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
