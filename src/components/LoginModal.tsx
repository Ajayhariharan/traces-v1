import { useEffect, useMemo, useState } from "react";
import { AlertCircle, BadgeCheck, Eye, EyeOff, KeyRound, LogIn, ShieldCheck, User, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import {
  type AdminRole,
  type AdminSession,
  authenticateAdminWithBackend,
  getCoordinatorAdminOptions,
} from "@/lib/scoresStore";
import { setApiToken } from "@/lib/backendApi";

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
  email?: string;
  eventTitles: string[];
  selectedEvents?: string[];
  isLocked?: boolean;
  teamName?: string;
  teamMembers?: TeamMemberSummary[];
  accommodationRequired: string;
  paymentStatus: string;
}

export function LoginModal({
  open,
  asPage = false,
  initialMode = "participant",
  onClose,
  onAuthenticated,
  onAdminAuthenticated,
}: {
  open: boolean;
  asPage?: boolean;
  initialMode?: "participant" | "admin";
  onClose: () => void;
  onAuthenticated: (p: LoggedInParticipant) => void;
  onAdminAuthenticated?: (admin: AdminSession) => void;
}) {
  const coordinatorOptions = useMemo(() => getCoordinatorAdminOptions(), []);

  const [mode, setMode] = useState<"participant" | "admin">(initialMode);
  const [participantId, setParticipantId] = useState("");
  const [secret, setSecret] = useState("");
  const [adminRole, setAdminRole] = useState<AdminRole>("Faculty");
  const [adminName, setAdminName] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    setAdminName(adminRole === "Faculty" ? "" : (coordinatorOptions[0]?.name ?? ""));
  }, [adminRole, coordinatorOptions]);

  useEffect(() => {
    if (!open || asPage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, asPage, onClose]);

  if (!open && !asPage) return null;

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
          action: "participant_login",
          dob: secret.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        token?: string;
        participant?: LoggedInParticipant;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.participant) {
        setError(json.error || "Details don't match");
        return;
      }
      setApiToken(json.token ?? null);
      setParticipantId("");
      setSecret("");
      onAuthenticated(json.participant);
    } catch {
      setError("Unable to reach live login endpoint.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (loading) return;
    setLoading(true);
    setShowPasscode(false);
    const result = await authenticateAdminWithBackend(adminRole, adminName, adminPasscode)
      .finally(() => setLoading(false));
    if (!result.ok) {
      setError(/^Invalid (Admin|Coordinator|Faculty) password/i.test(result.error)
        ? "Passcodes changed. Use the latest " + (adminRole === "Coordinator" ? "coordinator" : "admin") + " passcode."
        : result.error);
      return;
    }
    setAdminName("");
    setAdminPasscode("");
    onAdminAuthenticated?.(result.session);
  };

  const card = (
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
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#A1D0B5]/35 bg-[#071011]/80 sm:h-9 sm:w-9 sm:rounded-lg">
                <ShieldCheck
                  className={`h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 ${
                    mode === "admin" ? "text-[#D4B074]" : "text-[#6EE7B7]"
                  }`}
                />
              </span>
              <div className="min-w-0">
                <p className="font-mono-hud text-[7.5px] font-semibold tracking-wider text-[#D4B074] uppercase sm:text-[9.5px]">
                  {BRAND.name} {mode === "admin" ? "Admin" : "Portal"}
                </p>
                <h2
                  id="participant-access-title"
                  className="font-display text-[11px] font-bold whitespace-nowrap text-[#F2ECE1] sm:text-lg"
                >
                  {mode === "admin" ? "Admin Sign In" : "Participant Sign In"}
                </h2>
              </div>
            </div>

            {asPage ? null : (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close login modal"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#A1D0B5]/30 bg-[#071011]/80 text-[#CFD9D2] hover:border-[#6EE7B7] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {mode === "participant" ? (
            <form onSubmit={handleSubmitParticipant} className="mt-2.5 space-y-2 sm:mt-4 sm:space-y-3">
              <div className="space-y-1 sm:space-y-1.5">
                <label
                  htmlFor="asm-pid"
                  className="block text-[9.5px] font-semibold text-[#E2E8F0] sm:text-[11.5px]"
                >
                  Participant ID
                </label>
                <div className="relative">
                  <BadgeCheck className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6EE7B7] sm:left-3 sm:h-4 sm:w-4" />
                  <input
                    id="asm-pid"
                    type="text"
                    required
                    autoComplete="username"
                    value={participantId}
                    onChange={(e) => setParticipantId(e.target.value)}
                    placeholder="e.g. TX00000"
                    className="h-8 w-full rounded-md border border-[#A1D0B5]/35 bg-[#071011]/88 pr-2 pl-7.5 text-[11px] text-[#F2ECE1] placeholder:text-[10px] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none sm:h-10 sm:rounded-lg sm:pr-3 sm:pl-9 sm:text-sm sm:placeholder:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1 sm:space-y-1.5">
                <label
                  htmlFor="asm-secret"
                  className="block text-[9.5px] font-semibold text-[#E2E8F0] sm:text-[11.5px]"
                >
                  Date of Birth
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#D4B074] sm:left-3 sm:h-4 sm:w-4" />
                  <input
                    id="asm-secret"
                    type="text"
                    required
                    autoComplete="bday"
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    placeholder="YYYY-MM-DD / DD/MM/YYYY"
                    className="h-8 w-full rounded-md border border-[#A1D0B5]/35 bg-[#071011]/88 pr-2 pl-7.5 text-[11px] text-[#F2ECE1] placeholder:text-[9px] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none sm:h-10 sm:rounded-lg sm:pr-3 sm:pl-9 sm:text-sm sm:placeholder:text-sm"
                  />
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-1.5 rounded-md border border-amber-400/45 bg-amber-900/35 px-2 py-1.5 text-[10px] font-medium text-amber-200 sm:gap-2 sm:rounded-lg sm:px-3 sm:py-2 sm:text-xs"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>{error}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="glow-btn-assemble mt-1 flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md text-[10px] font-semibold tracking-wider uppercase disabled:opacity-60 sm:h-10 sm:gap-2 sm:rounded-lg sm:text-xs"
              >
                <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{loading ? "Signing In..." : "Sign In"}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitAdmin} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(["Faculty", "Coordinator"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      if (loading || role === adminRole) return;
                      setShowPasscode(false);
                      setAdminPasscode("");
                      setAdminRole(role);
                      setError(null);
                    }}
                    className={`cursor-pointer rounded-lg border py-1.5 font-mono-hud text-[10.5px] font-bold uppercase transition ${
                      adminRole === role
                        ? "border-[#D4B074] bg-[#D4B074]/18 text-[#F1D38D]"
                        : "border-[#A1D0B5]/25 bg-[#071011]/70 text-[#8FA39A] hover:text-white"
                    }`}
                  >
                    {role === "Faculty" ? "Admin" : "Coordinator"}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="adm-name"
                  className="block text-[11px] font-semibold text-[#E2E8F0]"
                >
                  {adminRole === "Faculty" ? "Admin ID" : "Coordinator Username"}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6EE7B7]" />
                  {adminRole === "Faculty" ? (
                    <input
                      id="adm-name"
                      type="text"
                      required
                      autoComplete="off"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Enter Admin ID"
                      className="h-9 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/95 pr-3 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#D4B074] focus:outline-none"
                    />
                  ) : (
                    <select
                      id="adm-name"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/95 pr-3 pl-9 text-xs text-[#F2ECE1] focus:border-[#D4B074] focus:outline-none"
                    >
                      {coordinatorOptions.map((opt) => (
                        <option key={opt.name} value={opt.name}>
                          {opt.name} — {opt.eventsLabel}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="adm-code"
                  className="block text-[11px] font-semibold text-[#E2E8F0]"
                >
                  Access Passcode
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#D4B074]" />
                  <input
                    id="adm-code"
                    type={showPasscode ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder="Current passcode"
                    className="h-9 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 pr-9 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#D4B074] focus:outline-none"
                  />
                  <button type="button" aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                    className="absolute right-0 top-0 grid h-9 w-9 place-items-center"
                    onClick={() => setShowPasscode(value => !value)}>
                    {showPasscode ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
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
                type="submit" disabled={loading}
                className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4B074]/70 bg-[#D4B074]/22 text-xs font-bold tracking-wider text-[#FFF3CC] uppercase transition hover:bg-[#D4B074]/35"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{loading ? "Signing in..." : "Enter Admin Portal"}</span>
              </button>
            </form>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#A1D0B5]/25 pt-3 sm:mt-4">
            <span className="text-[10px] text-[#9FB0A8] sm:text-[11px]">New participant?</span>
            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#F1D38D]/70 bg-[#D4B074]/25 px-3 py-1 text-[10.5px] font-bold tracking-wide text-[#FFF3CC] shadow-[0_0_14px_rgba(212,176,116,0.32)] transition hover:bg-[#D4B074]/40 hover:shadow-[0_0_18px_rgba(241,211,141,0.48)] sm:rounded-lg sm:px-3.5 sm:py-1.5 sm:text-xs"
            >
              Register →
            </a>
          </div>
        </div>
      </div>
  );

  const participantNote =
    mode === "participant" ? (
      <div className="w-full max-w-[460px] rounded-xl border border-[#A1D0B5]/25 bg-[#071011]/85 px-4 py-2.5 text-center text-[11px] leading-relaxed text-[#C7D7D0] shadow-lg backdrop-blur-sm sm:text-xs">
        <span className="font-semibold text-[#D4B074]">Note:</span>{" "}
        Register first — a Participant ID will be generated at the end. Use that ID as your username and your Date of Birth (YYYY-MM-DD or DD/MM/YYYY) as your password to sign in.
      </div>
    ) : null;

  if (asPage) {
    return (
      <main
        aria-labelledby="participant-access-title"
        className="flex min-h-screen w-full flex-col items-center justify-center gap-4 px-4 pt-24 pb-28 sm:px-8"
      >
        {card}
        {participantNote}
      </main>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="participant-access-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/72 p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      {card}
      {participantNote}
    </div>
  );
}
