import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

export interface OdinforceIntroProps {
  onExitStart?: () => void;
  onComplete: () => void;
}

type IntroPhase = "loading" | "playing" | "finishing" | "exiting" | "completed";

const FINAL_HOLD_MS = 280;
const EXIT_FADE_MS = 920;
const SKIP_FADE_MS = 320;
const SKIP_REVEAL_MS = 800;
const STARTUP_WATCHDOG_MS = 3000;
const STALL_WATCHDOG_MS = 2500;

export function OdinforceIntro({ onExitStart, onComplete }: OdinforceIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>("loading");
  const [showSkip, setShowSkip] = useState(false);
  const [wasSkipped, setWasSkipped] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onExitStartRef = useRef(onExitStart);
  onExitStartRef.current = onExitStart;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const hasStartedRef = useRef(false);
  const isExitingRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const lastProgressTimeRef = useRef(0);

  const timersRef = useRef<number[]>([]);
  const startupTimerRef = useRef<number | null>(null);
  const stallTimerRef = useRef<number | null>(null);
  const skipTimerRef = useRef<number | null>(null);

  const videoSrc = `${import.meta.env.BASE_URL}animation/TRACES27-Odinforce.mp4`;

  const clearTimer = (ref: { current: number | null }) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      ref.current = null;
    }
  };

  const clearAllTimers = useCallback(() => {
    clearTimer(startupTimerRef);
    clearTimer(stallTimerRef);
    clearTimer(skipTimerRef);
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const releaseVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    try {
      video.pause();
      video.removeAttribute("src");
      video.load();
    } catch {
      // Ignore cleanup errors on detached media elements
    }
  }, []);

  const finishOnce = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    clearAllTimers();
    releaseVideo();
    document.documentElement.removeAttribute("data-intro-active");
    setPhase("completed");
    onCompleteRef.current();
  }, [clearAllTimers, releaseVideo]);

  const beginExit = useCallback(
    (skipped: boolean) => {
      if (hasCompletedRef.current || isExitingRef.current) return;
      isExitingRef.current = true;
      clearTimer(startupTimerRef);
      clearTimer(stallTimerRef);
      clearTimer(skipTimerRef);
      onExitStartRef.current?.();

      if (skipped) {
        setWasSkipped(true);
        const video = videoRef.current;
        if (video) {
          try {
            video.pause();
          } catch {
            // Ignore
          }
        }
        setPhase("exiting");
        const id = window.setTimeout(finishOnce, SKIP_FADE_MS);
        timersRef.current.push(id);
        return;
      }

      setPhase("exiting");
      const id = window.setTimeout(finishOnce, EXIT_FADE_MS);
      timersRef.current.push(id);
    },
    [finishOnce]
  );

  const armStallWatchdog = useCallback(() => {
    clearTimer(stallTimerRef);
    if (!hasStartedRef.current || isExitingRef.current || hasCompletedRef.current) return;
    stallTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video || video.ended || isExitingRef.current) return;
      const progressed = Math.abs(video.currentTime - lastProgressTimeRef.current) > 0.01;
      if (!progressed) {
        if (import.meta.env.DEV) {
          console.warn("[OdinforceIntro] Playback stalled; revealing homepage.");
        }
        beginExit(true);
      }
    }, STALL_WATCHDOG_MS);
  }, [beginExit]);

  const handleVideoEnded = useCallback(() => {
    if (hasCompletedRef.current || isExitingRef.current) return;
    clearTimer(startupTimerRef);
    clearTimer(stallTimerRef);
    setPhase("finishing");
    const holdId = window.setTimeout(() => beginExit(false), FINAL_HOLD_MS);
    timersRef.current.push(holdId);
  }, [beginExit]);

  const handleVideoPlaying = useCallback(() => {
    if (hasCompletedRef.current || isExitingRef.current) return;
    hasStartedRef.current = true;
    clearTimer(startupTimerRef);
    const video = videoRef.current;
    if (video) {
      lastProgressTimeRef.current = video.currentTime;
    }
    setPhase("playing");
    armStallWatchdog();
  }, [armStallWatchdog]);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || isExitingRef.current || hasCompletedRef.current) return;
    if (video.currentTime > lastProgressTimeRef.current) {
      lastProgressTimeRef.current = video.currentTime;
      armStallWatchdog();
    }
  }, [armStallWatchdog]);

  const handleVideoError = useCallback(() => {
    if (hasCompletedRef.current) return;
    if (import.meta.env.DEV) {
      console.warn("[OdinforceIntro] Video failed to load or decode; bypassing intro.");
    }
    finishOnce();
  }, [finishOnce]);

  const handleSkip = useCallback(() => {
    beginExit(true);
  }, [beginExit]);

  useEffect(() => {
    // Respect prefers-reduced-motion immediately
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      finishOnce();
      return;
    }

    // Reset per-mount guards so React StrictMode dev remounts cleanly
    hasStartedRef.current = false;
    isExitingRef.current = false;
    hasCompletedRef.current = false;
    lastProgressTimeRef.current = 0;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.setAttribute("data-intro-active", "true");
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    // Reveal the subtle Skip button after 800ms
    skipTimerRef.current = window.setTimeout(() => {
      if (!isExitingRef.current && !hasCompletedRef.current) {
        setShowSkip(true);
      }
    }, SKIP_REVEAL_MS);

    // Startup watchdog: bypass intro if video cannot start within 3 seconds
    startupTimerRef.current = window.setTimeout(() => {
      if (!hasStartedRef.current && !isExitingRef.current && !hasCompletedRef.current) {
        if (import.meta.env.DEV) {
          console.warn("[OdinforceIntro] Video did not start within 3s; bypassing intro.");
        }
        finishOnce();
      }
    }, STARTUP_WATCHDOG_MS);

    // Escape key skips the intro
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        beginExit(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Ensure video is muted before triggering playback at 1.0x
    const video = videoRef.current;
    if (video) {
      video.defaultMuted = true;
      video.muted = true;
      video.playbackRate = 1.0;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          if (hasCompletedRef.current || isExitingRef.current) return;
          if (import.meta.env.DEV) {
            console.warn("[OdinforceIntro] Autoplay prevented or interrupted:", err);
          }
          finishOnce();
        });
      }
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearAllTimers();
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.removeAttribute("data-intro-active");
    };
  }, [beginExit, clearAllTimers, finishOnce]);

  if (phase === "completed") return null;

  const rootClasses = [
    "odinforce-intro",
    phase === "playing" ? "odinforce-intro--playing" : "",
    phase === "finishing" ? "odinforce-intro--finishing" : "",
    phase === "exiting" ? "odinforce-intro--exiting" : "",
    wasSkipped ? "odinforce-intro--skipped" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClasses}
      role="presentation"
      aria-label="TRACES’27 opening animation"
    >
      <div className="odinforce-intro__atmosphere" aria-hidden="true" />

      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        controls={false}
        loop={false}
        disablePictureInPicture
        aria-hidden="true"
        className="odinforce-intro__video"
        onPlaying={handleVideoPlaying}
        onTimeUpdate={handleTimeUpdate}
        onWaiting={armStallWatchdog}
        onStalled={armStallWatchdog}
        onEnded={handleVideoEnded}
        onError={handleVideoError}
      />

      <button
        type="button"
        onClick={handleSkip}
        className={`odinforce-intro__skip ${
          showSkip && phase !== "exiting" ? "odinforce-intro__skip--visible" : ""
        }`}
        aria-label="Skip opening animation"
      >
        <span>Skip Intro</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
