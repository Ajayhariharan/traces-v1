import { useEffect, useState } from "react";
import { AlertCircle, BadgeCheck, KeyRound, Lock, LogIn, ShieldCheck, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

export interface LoggedInParticipant {
  participantId: string;
  fullName: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  maskedMobile: string;
  eventTitles: string[];
  accommodationRequired: string;
  paymentStatus: string;
}

export function LoginModal({
  open,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (p: LoggedInParticipant) => void;
}) {
  const [participantId, setParticipantId] = useState("");
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participantId.trim(),
          secret: secret.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        participant?: LoggedInParticipant;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.participant) {
        setError(json.error || "Details don't match");
        return;
      }
      setParticipantId("");
      setSecret("");
      onAuthenticated(json.participant);
    } catch {
      setError("Unable to reach live login endpoint.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="participant-access-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className="hud-panel w-full max-w-[420px] overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[3px] w-full bg-[#9E1B32]" />

        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5">
                <ShieldCheck className="h-5 w-5 text-[#C99A3E]" />
              </span>
              <div>
                <p className="font-mono-hud text-[10px] font-semibold tracking-wider text-[#C99A3E] uppercase">
                  {BRAND.name} Portal
                </p>
                <h2
                  id="participant-access-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Participant Sign In
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#CBD5E1] hover:border-[#C99A3E] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#94A3B8]">
            Enter your <span className="font-semibold text-white">Participant ID</span> and{" "}
            <span className="font-semibold text-white">Date of Birth</span> (or your registered
            10-digit Mobile Number until DOB is added to the form).
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="asm-pid"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Participant ID
              </label>
              <div className="relative">
                <BadgeCheck className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="asm-pid"
                  type="text"
                  required
                  autoComplete="username"
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  placeholder="e.g. TRACES27DA0001"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#080B12]/80 pr-4 pl-10 text-sm text-white placeholder:text-[#64748B] focus:border-[#C99A3E] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="asm-secret"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Date of Birth or Mobile Number
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="asm-secret"
                  type="text"
                  required
                  autoComplete="current-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="YYYY-MM-DD / DD/MM/YYYY or 10-digit Mobile"
                  className="h-11 w-full rounded-lg border border-white/15 bg-[#080B12]/80 pr-4 pl-10 text-sm text-white placeholder:text-[#64748B] focus:border-[#C99A3E] focus:outline-none"
                />
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#9E1B32]/50 bg-[#9E1B32]/15 px-3 py-2.5 text-xs font-medium text-[#FCA5A5]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="glow-btn-assemble mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? "Signing In..." : "Sign In"}</span>
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              <span>Verified via Google Sheets</span>
            </span>
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#C99A3E] hover:underline"
            >
              Register →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
