import { useEffect, useRef, useState } from "react";
import { ExternalLink, Maximize2, Minimize2 } from "lucide-react";
import {
  CAMPUS_TOUR_EMBED_URL,
  OFFICIAL_TCE_TOUR_URL,
  TOUR_PROVIDER_NAME,
  TOUR_PROVIDER_URL,
} from "@/config/venueTourMapping";
import { HeimdallEye } from "./HeimdallEye";

interface CampusTourViewerProps {
  selectedVenueName: string;
}

export function CampusTourViewer({ selectedVenueName }: CampusTourViewerProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Show a helpful external-link notice after 6s so visitors are never stuck waiting
  useEffect(() => {
    if (loaded) return;
    const t = window.setTimeout(() => setSlowNotice(true), 6000);
    return () => window.clearTimeout(t);
  }, [loaded]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === frameRef.current);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = frameRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Fallback safely if browser blocks fullscreen
    }
  };

  return (
    <div
      ref={frameRef}
      className="hv-viewer-frame flex h-[420px] w-full flex-col sm:h-[520px] lg:h-[620px]"
    >
      {/* Non-interactive Asgardian corner ornaments */}
      <span className="hv-viewer-corner hv-viewer-corner--tl" aria-hidden="true" />
      <span className="hv-viewer-corner hv-viewer-corner--tr" aria-hidden="true" />
      <span className="hv-viewer-corner hv-viewer-corner--bl" aria-hidden="true" />
      <span className="hv-viewer-corner hv-viewer-corner--br" aria-hidden="true" />

      {/* Compact Top Utility Strip (pointer-events only on visible strip) */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#FFD166]/20 bg-[#070311]/90 px-3 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#34D399]" aria-hidden="true" />
          <p className="hv-font-mono truncate text-[10px] font-bold tracking-[0.12em] text-[#FFD166] uppercase sm:text-[11px]">
            TCE 360° Campus Tour · {selectedVenueName}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={OFFICIAL_TCE_TOUR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hv-pill hv-pill--cyan min-h-[28px] px-2.5 py-1 text-[10px]"
          >
            <span className="hidden sm:inline">Official Tour</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="hv-pill min-h-[28px] cursor-pointer px-2.5 py-1 text-[10px]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3 w-3" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {/* Main Real TCE 360° Virtual Tour Container */}
      <div className="relative flex-1 min-h-0 w-full bg-[#070311]">
        {!loaded ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#070311]/96 px-6 text-center">
            <HeimdallEye size={64} />
            <div>
              <p className="hv-font-sub text-sm font-bold tracking-[0.16em] text-[#FFD166] uppercase">
                Opening Heimdall’s Vision
              </p>
              <p className="mt-1 text-xs text-[#C4C8D8]">
                Connecting to the official TCE campus tour…
              </p>
            </div>
            <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <div className="hv-loading-sweep h-full w-1/2 rounded-full bg-gradient-to-r from-[#00D4FF] via-[#FFD166] to-[#A855F7]" />
            </div>

            {slowNotice ? (
              <div className="mt-2 space-y-2">
                <p className="text-[11px] text-[#94A3B8]">
                  Having trouble loading the embedded tour?
                </p>
                <a
                  href={OFFICIAL_TCE_TOUR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hv-btn-gold"
                >
                  <span>Open Official 360° Tour</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : null}
          </div>
        ) : null}

        <iframe
          title="Thiagarajar College of Engineering 360° Campus Tour"
          src={`${CAMPUS_TOUR_EMBED_URL}?mute=1&sound=off&audio=0`}
          width="100%"
          height="100%"
          allow="fullscreen; gyroscope; accelerometer"
          allowFullScreen
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className="heimdall-campus-viewer"
        />
      </div>

      {/* Provider Attribution Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FFD166]/15 bg-[#070311]/92 px-3 py-1.5 text-[10px] text-[#94A3B8]">
        <span>
          Campus tour by{" "}
          <a
            href={TOUR_PROVIDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFD166] hover:underline"
          >
            {TOUR_PROVIDER_NAME}
          </a>{" "}
          · General campus panorama (no verified per-hall deep links)
        </span>
        <span className="hv-font-mono">Drag to explore · Scroll to zoom</span>
      </div>
    </div>
  );
}
