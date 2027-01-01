import { useState } from "react";
import { LayoutList, LogOut, Maximize2, X } from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { visualConfig } from "@/config/visual";

export function Navbar({
  pageTitle,
  participant,
  isSignedIn,
  sidebarOpen,
  onOpenSidebar,
  onNavigateHome,
  onSignOut,
  juryFocusMode,
  onToggleJuryFocusMode,
}: {
  pageTitle?: string;
  participant?: LoggedInParticipant | null;
  isSignedIn?: boolean;
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
  onNavigateHome: () => void;
  onSignOut?: () => void;
  juryFocusMode?: boolean;
  onToggleJuryFocusMode?: () => void;
}) {
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const canLogout = Boolean((participant || isSignedIn) && onSignOut);

  return (
    <>
    <header
      className={`safe-top-pad fixed inset-x-0 top-0 w-full ${
        pageTitle
          ? "border-b border-white/10 bg-[#060c0e]/68 backdrop-blur-md sm:border-b-0 sm:bg-transparent sm:backdrop-blur-none"
          : "bg-transparent"
      } ${sidebarOpen ? "z-[60]" : "z-40"}`}
    >
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        {/* Top-Left Fixed: TRACES Triangle Logo + Current Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label={`${BRAND.name} home`}
            className="flex shrink-0 cursor-pointer items-center transition-transform duration-200 hover:scale-105"
          >
            <img
              src={siteConfig.logos.tracesTriangle}
              alt={BRAND.name}
              style={{ filter: "drop-shadow(0 4px 14px rgba(110, 231, 183, 0.28))" }}
              className="h-12 w-12 object-contain sm:h-14 sm:w-14"
            />
          </button>

          {pageTitle ? (
            <>
              <span
                aria-hidden="true"
                className="hidden h-6 w-px bg-[#D4B074]/40 sm:inline-block"
              />
              <span
                style={{
                  fontFamily: '"Cinzel Decorative", "Cinzel", Georgia, serif',
                  backgroundImage:
                    "linear-gradient(180deg, #fff1ba 0%, #ffd166 55%, #b98b3d 100%)",
                  filter: "drop-shadow(0 3px 12px rgba(0, 0, 0, 0.8))",
                }}
                className={`truncate whitespace-nowrap bg-clip-text leading-tight font-black text-transparent uppercase sm:text-2xl sm:tracking-[0.12em] lg:text-[1.75rem] ${
                  pageTitle.length > 18
                    ? "text-[9.5px] tracking-[0.03em]"
                    : pageTitle.length > 12
                      ? "text-[11px] tracking-[0.05em]"
                      : "text-[13px] tracking-[0.08em]"
                }`}
              >
                {pageTitle}
              </span>
            </>
          ) : null}
        </div>

        {/* Top-Right Fixed: Jury View Toggle + Logout (when logged in) + Forged Runic 3-Line Sidebar Button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {onToggleJuryFocusMode ? (
            <button
              type="button"
              onClick={onToggleJuryFocusMode}
              aria-pressed={Boolean(juryFocusMode)}
              aria-label={juryFocusMode ? "Switch to full table view" : "Switch to list and rubric focus view"}
              title={juryFocusMode ? "Full Table View" : "List & Rubric View"}
              style={{
                background: juryFocusMode
                  ? "linear-gradient(180deg, rgba(16, 107, 86, 0.92) 0%, rgba(10, 62, 50, 0.95) 100%)"
                  : "linear-gradient(180deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.95) 100%)",
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/55 p-0 font-mono-hud text-[11px] font-bold tracking-wider text-[#F2ECE1] uppercase shadow-[0_0_14px_rgba(110,231,183,0.22)] backdrop-blur-sm transition hover:border-[#6EE7B7] hover:brightness-110 sm:h-9 sm:w-auto sm:gap-1.5 sm:rounded-lg sm:px-3.5"
            >
              {juryFocusMode ? (
                <>
                  <Maximize2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  <span className="hidden sm:inline">Full Table</span>
                </>
              ) : (
                <>
                  <LayoutList className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  <span className="hidden sm:inline">List View</span>
                </>
              )}
            </button>
          ) : null}

          {canLogout ? (
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              aria-label="Logout"
              style={{
                background: "linear-gradient(180deg, rgba(139, 38, 53, 0.9) 0%, rgba(74, 16, 25, 0.95) 100%)",
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/55 p-0 font-mono-hud text-[11px] font-bold tracking-wider text-[#FFE4E6] uppercase shadow-[0_0_16px_rgba(139,38,53,0.45)] backdrop-blur-sm transition hover:border-[#FFD166] hover:brightness-110 sm:h-9 sm:w-auto sm:gap-1.5 sm:rounded-lg sm:px-3.5"
            >
              <LogOut className="h-3.5 w-3.5 text-[#FFD166]" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          ) : null}

          <button
            type="button"
            aria-label={sidebarOpen ? "Close navigation sidebar" : "Open navigation sidebar"}
          aria-expanded={sidebarOpen}
          aria-controls="traces-navigation-sidebar"
          onClick={onOpenSidebar}
          className="group inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-transparent transition-transform duration-200 hover:scale-105 sm:h-14 sm:w-14"
        >
          <svg
            viewBox="0 0 28 28"
            aria-hidden="true"
            style={{ filter: "drop-shadow(0 0 10px rgba(110, 231, 183, 0.35))" }}
            className="h-9 w-9 transition-[filter] duration-200 group-hover:[filter:drop-shadow(0_0_12px_rgba(212,176,116,0.55))] sm:h-10 sm:w-10"
          >
            <defs>
              <linearGradient id="gowSidebarBars" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="55%" stopColor="#F2ECE1" />
                <stop offset="100%" stopColor="#D4B074" />
              </linearGradient>
            </defs>
            {/* Top bar -> upper diagonal of X */}
            <rect
              x={sidebarOpen ? 3 : 3}
              y={sidebarOpen ? 12.4 : 5.5}
              width="22"
              height="3.2"
              rx="1.6"
              fill="url(#gowSidebarBars)"
              style={{
                transformOrigin: "14px 14px",
                transform: sidebarOpen ? "rotate(45deg)" : "rotate(0deg)",
                transition: "all 260ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
            {/* Middle bar -> fades out */}
            <rect
              x="10"
              y="12.4"
              width="15"
              height="3.2"
              rx="1.6"
              fill="url(#gowSidebarBars)"
              style={{
                opacity: sidebarOpen ? 0 : 1,
                transition: "opacity 180ms ease",
              }}
            />
            {/* Bottom bar -> lower diagonal of X */}
            <rect
              x={sidebarOpen ? 3 : 17}
              y={sidebarOpen ? 12.4 : 19.3}
              width={sidebarOpen ? 22 : 8}
              height="3.2"
              rx="1.6"
              fill="url(#gowSidebarBars)"
              style={{
                transformOrigin: "14px 14px",
                transform: sidebarOpen ? "rotate(-45deg)" : "rotate(0deg)",
                transition: "all 260ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </svg>
        </button>
        </div>
      </div>
    </header>

      {logoutConfirmOpen && onSignOut ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="navbar-logout-title"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLogoutConfirmOpen(false)}
        >
          <div
            className="profile-celtic-card relative w-full max-w-sm p-5 text-[#F2ECE1]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(false)}
              aria-label="Close logout confirmation"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8b2635]/70 bg-[#8b2635]/25 text-[#FDA4AF]">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                  Session
                </p>
                <h2 id="navbar-logout-title" className="font-display text-lg font-bold text-white">
                  Confirm Logout?
                </h2>
              </div>
            </div>

            <p className="mt-3.5 text-xs leading-relaxed text-[#CBD5E1]">
              {participant ? (
                <>
                  Are you sure you want to sign out of{" "}
                  <strong className="text-white">{participant.fullName}</strong> (
                  <span className="font-mono-hud text-[#D4B074]">{participant.participantId}</span>)?
                </>
              ) : (
                "Are you sure you want to sign out of your current session?"
              )}
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutConfirmOpen(false);
                  onSignOut();
                }}
                style={{
                  background: "linear-gradient(180deg, rgba(139, 38, 53, 0.95) 0%, rgba(74, 16, 25, 0.98) 100%)",
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4B074]/55 px-4 text-xs font-semibold text-[#FFE4E6] transition hover:border-[#FFD166] hover:brightness-110"
              >
                <LogOut className="h-3.5 w-3.5 text-[#FFD166]" />
                <span>Yes, Logout</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
