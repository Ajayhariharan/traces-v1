import { useEffect, useState } from "react";
import { AlertCircle, BadgeCheck, KeyRound, LogIn, ShieldCheck, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

export interface TeamMemberSummary {
  participantId: string;
  fullName: string;
  department?: string;
  yearOfStudy?: string;
}

export interface LoggedInParticipant {
  participantId: string;
  fullName: string;
  gender?: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  maskedMobile: string;
  eventTitles: string[];
  teamName?: string;
  teamMembers?: TeamMemberSummary[];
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
    if (open) {
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmitParticipant = async (e: React.FormEvent) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[520px] drop-shadow-[0_28px_60px_rgba(0,0,0,0.88)]"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src="/brand/login-runestone.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[14%_18%] rounded-sm bg-[#060c0e]/45"
        />

        <div className="relative z-10 px-[21%] py-[18%] sm:px-[22%] sm:py-[17%]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/80">
                <ShieldCheck className="h-4.5 w-4.5 text-[#6EE7B7]" />
              </span>
              <div>
                <p className="font-mono-hud text-[9.5px] font-semibold tracking-wider text-[#D4B074] uppercase">
                  {BRAND.name} Portal
                </p>
                <h2
                  id="participant-access-title"
                  className="font-display text-base font-bold text-[#F2ECE1] sm:text-lg"
                >
                  Participant Sign In
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#A1D0B5]/30 bg-[#071011]/80 text-[#CFD9D2] hover:border-[#6EE7B7] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmitParticipant} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="asm-pid"
                className="block text-[11.5px] font-semibold text-[#E2E8F0]"
              >
                Participant ID
              </label>
              <div className="relative">
                <BadgeCheck className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6EE7B7]" />
                <input
                  id="asm-pid"
                  type="text"
                  required
                  autoComplete="username"
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  placeholder="e.g. TRACES27XX00000"
                  className="h-10 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 pr-3 pl-9 text-sm text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="asm-secret"
                className="block text-[11.5px] font-semibold text-[#E2E8F0]"
              >
                Date of Birth or Mobile Number
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#D4B074]" />
                <input
                  id="asm-secret"
                  type="text"
                  required
                  autoComplete="current-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="YYYY-MM-DD / 10-digit Mobile"
                  className="h-10 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 pr-3 pl-9 text-sm text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none"
                />
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-900/35 px-3 py-2 text-xs font-medium text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="glow-btn-assemble mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-xs font-semibold tracking-wider uppercase disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? "Signing In..." : "Sign In"}</span>
            </button>
          </form>

          <div className="mt-4 flex items-center justify-end border-t border-[#A1D0B5]/25 pt-3 text-[10.5px]">
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#D4B074] hover:underline"
            >
              Register →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
