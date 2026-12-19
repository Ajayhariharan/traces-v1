import { useEffect } from "react";
import {
  BedDouble,
  Building2,
  Calendar,
  ExternalLink,
  Flame,
  HelpCircle,
  Home,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Rocket,
  Sun,
  X,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { PageRoute } from "@/types/navigation";
import type { LoggedInParticipant } from "./LoginModal";

interface SidebarNavItem {
  page: PageRoute;
  label: string;
  icon: typeof Home;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  { page: "home", label: "Welcome", icon: Home },
  { page: "about", label: "About & Highlights", icon: Building2 },
  { page: "events", label: "Competitions (22)", icon: ListChecks },
  { page: "clubs", label: "9 Shristhi Clubs", icon: Flame },
  { page: "schedule", label: "2-Day Schedule", icon: Calendar },
  { page: "venues", label: "Campus Venues", icon: MapPin },
  { page: "register", label: "Registration & QR", icon: Rocket },
  { page: "team", label: "Team & Accommodation", icon: BedDouble },
  { page: "contact", label: "FAQs & Contact", icon: HelpCircle },
];

export function Sidebar({
  theme,
  activePage,
  participant,
  open,
  onToggleTheme,
  onClose,
  onNavigatePage,
  onOpenLogin,
  onSignOut,
}: {
  theme: "dark" | "light";
  activePage: PageRoute;
  participant: LoggedInParticipant | null;
  open: boolean;
  onToggleTheme: () => void;
  onClose: () => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 transition-[visibility] duration-300 ${
        open ? "pointer-events-auto visible" : "pointer-events-none invisible"
      }`}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ease-out ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id="traces-navigation-sidebar"
        aria-label="Navigation sidebar"
        style={{ filter: "drop-shadow(-10px 0 28px rgba(15, 23, 42, 0.32))" }}
        className={`fixed top-0 right-0 bottom-0 h-[100dvh] w-[356px] max-w-[92vw] transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Left-pointing chevron silhouette matching the sidebar shape design */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M 14.5 0 L 100 0 L 100 100 L 18 100 Q 14.5 100 13.6 97 L 1.2 51 Q 0.4 48.5 1.2 46 L 14.5 0 Z"
            fill="var(--bg-sidebar)"
          />
          <path
            d="M 14.5 0 L 1.2 46 Q 0.4 48.5 1.2 51 L 13.6 97 Q 14.5 100 18 100 L 100 100"
            fill="none"
            stroke="var(--border-color)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative flex h-full w-full flex-col pr-5 pl-[16%] sm:pr-6 sm:pl-16">
          <div
            style={{ borderColor: "var(--border-color)" }}
            className="flex h-16 shrink-0 items-center justify-between border-b"
          >
            <div className="flex items-center gap-2.5">
              <img
                src={siteConfig.logos.tracesTriangle}
                alt={BRAND.name}
                className="h-7 w-7 object-contain"
              />
              <span className="font-display text-sm font-bold text-white">{BRAND.name}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation sidebar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#C99A3E]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="no-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto py-4">
            {participant ? (
              <button
                type="button"
                onClick={() => {
                  onNavigatePage("dashboard");
                  onClose();
                }}
                className={`mb-2 flex h-10 w-full shrink-0 items-center gap-3 rounded-lg border px-3 text-left text-sm font-semibold ${
                  activePage === "dashboard"
                    ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/15 text-[#2DD4BF]"
                    : "border-white/15 bg-white/5 text-white hover:border-[#2DD4BF]/50"
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                <span className="truncate">My Home ({participant.participantId})</span>
              </button>
            ) : null}

            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => {
                    onNavigatePage(item.page);
                    onClose();
                  }}
                  className={`flex h-10 w-full shrink-0 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium ${
                    isActive
                      ? "border-l-2 border-[#C99A3E] bg-[#9E1B32]/20 font-semibold text-[#C99A3E]"
                      : "text-[#CBD5E1] hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div style={{ borderColor: "var(--border-color)" }} className="space-y-2 border-t py-4">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white hover:border-[#C99A3E]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-4 w-4 text-[#C99A3E]" aria-hidden="true" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="glow-btn-assemble flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white"
            >
              <span>Register for {BRAND.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {participant ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#9E1B32]/55 bg-[#9E1B32]/15 text-xs font-semibold text-[#FCA5A5] hover:bg-[#9E1B32]/25"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogin();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-white hover:border-[#C99A3E]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>Participant Login</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
