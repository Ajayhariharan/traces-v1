import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

export interface OdinforceIntroProps {
  onExitStart?: () => void;
  onComplete: () => void;
}

const PRELOAD_ASSETS = [
  "/brand/background.jpg",
  "/brand/sbg.jpg",
  "/brand/mountain.png",
  "/brand/stone.png",
  "/brand/tr.png",
  "/brand/ces.png",
  "/brand/traces-triangle.png",
  "/brand/traces-logo.png",
  "/brand/tce-top-banner.png",
  "/brand/shrishti-logo.png",
  "/brand/runestone-card.png",
  "/brand/mission-scroll.png",
  "/brand/dossier-scroll.png",
  "/brand/login-runestone.png",
  "/brand/cart-tablet.png",
  "/brand/profile-celtic-frame.png",
  "/brand/team-bg.jpg",
  "/brand/team-arch-frame.png",
  "/brand/temple-door.jpg",
  "/brand/temple-door-frame.png",
  "/brand/temple-door-left.png",
  "/brand/temple-door-right.png",
  "/brand/tce-mythic-building.jpg",
  "/brand/tce-mythic-building-fg.png",
  "/brand/relics/compass.png",
  "/brand/relics/crystal.png",
  "/brand/relics/key.png",
  "/brand/relics/medallion.png",
  "/brand/relics/scroll.png",
  "/brand/relics/tablet.png",
  "/assets/yggdrasil/realms/asgard.jpg",
  "/assets/yggdrasil/realms/alfheim.jpg",
  "/assets/yggdrasil/realms/muspelheim.jpg",
  "/assets/yggdrasil/realms/vanaheim.jpg",
  "/assets/yggdrasil/realms/midgard.jpg",
  "/assets/yggdrasil/realms/niflheim.jpg",
  "/assets/yggdrasil/realms/jotunheim.jpg",
  "/assets/yggdrasil/realms/svartalfheim.jpg",
  "/assets/yggdrasil/realms/helheim.jpg",
];

const EXIT_FADE_MS = 450;
const MAX_PRELOAD_WAIT_MS = 12000;

/**
 * Minimal obsidian preloader & Start gate.
 * Preloads all site assets & lets the Welcome page mount underneath before revealing it on Start.
 */
export function OdinforceIntro({ onExitStart, onComplete }: OdinforceIntroProps) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);

  const doneRef = useRef(false);
  const onExitStartRef = useRef(onExitStart);
  onExitStartRef.current = onExitStart;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const handleStart = useCallback(() => {
    if (doneRef.current || exiting) return;
    setExiting(true);
    onExitStartRef.current?.();
    window.setTimeout(() => {
      if (doneRef.current) return;
      doneRef.current = true;
      document.documentElement.removeAttribute("data-intro-active");
      onCompleteRef.current();
    }, EXIT_FADE_MS);
  }, [exiting]);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.setAttribute("data-intro-active", "true");
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    let cancelled = false;
    let loaded = 0;
    const total = PRELOAD_ASSETS.length;

    const markReady = () => {
      if (cancelled) return;
      setProgress(100);
      setReady(true);
    };

    const tick = () => {
      if (cancelled) return;
      loaded += 1;
      const pct = Math.min(100, Math.round((loaded / total) * 100));
      setProgress(pct);
      if (loaded >= total) markReady();
    };

    // Preload all site images & realm assets into browser cache
    const imgs: HTMLImageElement[] = PRELOAD_ASSETS.map((src) => {
      const img = new Image();
      img.onload = tick;
      img.onerror = tick;
      img.src = src;
      return img;
    });

    // Wait for window fonts/load safety net (never hangs past MAX_PRELOAD_WAIT_MS)
    const fallbackTimer = window.setTimeout(markReady, MAX_PRELOAD_WAIT_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      imgs.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.removeAttribute("data-intro-active");
    };
  }, []);

  useEffect(() => {
    if (!ready || exiting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, exiting, handleStart]);

  return (
    <div
      role="presentation"
      aria-label="TRACES’27 loading screen"
      style={{
        backgroundColor: "#0e0d0a",
        backgroundImage: "url('/brand/start-mandala-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-opacity duration-[450ms] ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {ready ? (
        <button
          type="button"
          onClick={handleStart}
          className="group inline-flex cursor-pointer items-center gap-3 rounded-full border border-[#D4B074]/75 bg-[#12100b]/85 px-10 py-3.5 font-display text-sm font-bold tracking-[0.28em] text-[#F7EEDB] uppercase shadow-[0_0_32px_rgba(212,176,116,0.22),0_12px_32px_rgba(0,0,0,0.8)] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[#F5D98E] hover:bg-[#D4B074]/20 hover:shadow-[0_0_44px_rgba(212,176,116,0.45)] active:scale-95"
        >
          <span>Start</span>
          <ArrowRight
            className="h-4 w-4 text-[#D4B074] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#FFF3CC]"
            aria-hidden="true"
          />
        </button>
      ) : (
        <div className="flex w-[190px] flex-col items-center gap-3 sm:w-[220px]">
          <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-[#D4B074]/20">
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-out"
              style={{
                width: `${progress}%`,
                backgroundImage:
                  "linear-gradient(90deg, #8D6A35 0%, #D4B074 55%, #FFF3CC 100%)",
                boxShadow: "0 0 12px rgba(212, 176, 116, 0.75)",
              }}
            />
          </div>
          <span className="font-mono-hud text-[11px] font-semibold tracking-[0.24em] text-[#E6CFA0]">
            {progress}%
          </span>
        </div>
      )}
    </div>
  );
}
