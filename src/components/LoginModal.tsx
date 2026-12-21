import { useEffect, useMemo, useState } from "react";
import { AlertCircle, BadgeCheck, KeyRound, LogIn, ShieldCheck, User, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import {
  type AdminRole,
  type AdminSession,
  authenticateAdmin,
  getCoordinatorAdminOptions,
  getFacultyAdminNames,
} from "@/lib/scoresStore";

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
  initialMode = "participant",
  onClose,
  onAuthenticated,
  onAdminAuthenticated,
}: {
  open: boolean;
  initialMode?: "participant" | "admin";
  onClose: () => void;
  onAuthenticated: (p: LoggedInParticipant) => void;
  onAdminAuthenticated?: (admin: AdminSession) => void;
}) {
  const facultyOptions = useMemo(() => getFacultyAdminNames(), []);
  const coordinatorOptions = useMemo(() => getCoordinatorAdminOptions(), []);

  const [mode, setMode] = useState<"participant" | "admin">(initialMode);
  const [participantId, setParticipantId] = useState("");
  const [secret, setSecret] = useState("");
  const [adminRole, setAdminRole] = useState<AdminRole>("Faculty");
  const [adminName, setAdminName] = useState("");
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
    setAdminName(
      adminRole === "Faculty"
        ? ""
        : (coordinatorOptions[0]?.name ?? "")
    );
  }, [adminRole, coordinatorOptions]);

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

  const handleSubmitAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = authenticateAdmin(adminRole, adminName, adminPasscode);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.session.role === "Admin") {
      try {
        window.sessionStorage.setItem("traces_admin_api_key", adminPasscode.trim());
      } catch {
        // Ignore storage errors
      }
    }
    setAdminName("");
    setAdminPasscode("");
    onAdminAuthenticated?.(result.session);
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
                <ShieldCheck
                  className={`h-4.5 w-4.5 ${
                    mode === "admin" ? "text-[#D4B074]" : "text-[#6EE7B7]"
                  }`}
                />
              </span>
              <div>
                <p className="font-mono-hud text-[9.5px] font-semibold tracking-wider text-[#D4B074] uppercase">
                  {BRAND.name} {mode === "admin" ? "Admin" : "Portal"}
                </p>
                <h2
                  id="participant-access-title"
                  className="font-display text-base font-bold text-[#F2ECE1] sm:text-lg"
                >
                  {mode === "admin" ? "Admin Sign In" : "Participant Sign In"}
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

          {/* Participant / Admin Switch Toggle */}
          <div
            role="tablist"
            aria-label="Login mode"
            className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-[#A1D0B5]/28 bg-[#071011]/85 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "participant"}
              onClick={() => {
                setMode("participant");
                setError(null);
              }}
              className={`cursor-pointer rounded-md py-1.5 font-mono-hud text-[10.5px] font-bold tracking-wider uppercase transition ${
                mode === "participant"
                  ? "bg-[#0f6b56]/75 text-[#BFF0D5]"
                  : "text-[#8FA39A] hover:text-white"
              }`}
            >
              Participant
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "admin"}
              onClick={() => {
                setMode("admin");
                setError(null);
              }}
              className={`cursor-pointer rounded-md py-1.5 font-mono-hud text-[10.5px] font-bold tracking-wider uppercase transition ${
                mode === "admin"
                  ? "bg-[#D4B074]/25 text-[#F1D38D] ring-1 ring-[#D4B074]/50"
                  : "text-[#8FA39A] hover:text-white"
              }`}
            >
              Admin
            </button>
          </div>

          {mode === "participant" ? (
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
                    placeholder="e.g. TRACES27DA0001"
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
          ) : (
            <form onSubmit={handleSubmitAdmin} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(["Faculty", "Coordinator"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setAdminRole(role);
                      setError(null);
                    }}
                    className={`cursor-pointer rounded-lg border py-1.5 font-mono-hud text-[10.5px] font-bold uppercase transition ${
                      adminRole === role
                        ? "border-[#D4B074] bg-[#D4B074]/18 text-[#F1D38D]"
                        : "border-[#A1D0B5]/25 bg-[#071011]/70 text-[#8FA39A] hover:text-white"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="adm-name"
                  className="block text-[11px] font-semibold text-[#E2E8F0]"
                >
                  {adminRole === "Faculty" ? "Faculty Name or Admin ID" : "Coordinator Username"}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6EE7B7]" />
                  {adminRole === "Faculty" ? (
                    <>
                      <input
                        id="adm-name"
                        type="text"
                        list="faculty-admin-options"
                        required
                        autoComplete="username"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder="Select faculty or enter Admin ID"
                        className="h-9 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/95 pr-3 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#D4B074] focus:outline-none"
                      />
                      <datalist id="faculty-admin-options">
                        {facultyOptions.map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                    </>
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
                    type="password"
                    required
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder="Enter access passcode"
                    className="h-9 w-full rounded-lg border border-[#A1D0B5]/35 bg-[#071011]/88 pr-3 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#D4B074] focus:outline-none"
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
                className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4B074]/70 bg-[#D4B074]/22 text-xs font-bold tracking-wider text-[#FFF3CC] uppercase transition hover:bg-[#D4B074]/35"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Enter Admin Portal</span>
              </button>
            </form>
          )}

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
