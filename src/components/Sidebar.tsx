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
        className={`absolute inset-0 bg-[#05030C]/72 backdrop-blur-[3px] transition-opacity duration-300 ease-out ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id="traces-navigation-sidebar"
        aria-label="Navigation sidebar"
        style={{ filter: "drop-shadow(-14px 0 36px rgba(56, 189, 248, 0.22))" }}
        className={`fixed top-0 right-0 bottom-0 h-[100dvh] w-[364px] max-w-[92vw] transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Left-pointing chevron silhouette with Thor / Odinforce energy border */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="thor-sidebar-bg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0C071E" />
              <stop offset="52%" stopColor="#070514" />
              <stop offset="100%" stopColor="#0E0B22" />
            </linearGradient>
            <linearGradient id="thor-sidebar-edge" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFD166" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FFD166" />
            </linearGradient>
          </defs>
          <path
            d="M 14.5 0 L 100 0 L 100 100 L 18 100 Q 14.5 100 13.6 97 L 1.2 51 Q 0.4 48.5 1.2 46 L 14.5 0 Z"
            fill="url(#thor-sidebar-bg)"
          />
          <path
            d="M 14.5 0 L 1.2 46 Q 0.4 48.5 1.2 51 L 13.6 97 Q 14.5 100 18 100 L 100 100"
            fill="none"
            stroke="url(#thor-sidebar-edge)"
            strokeWidth="1.8"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative flex h-full w-full flex-col pr-5 pl-[16%] sm:pr-6 sm:pl-16">
          <div
            style={{ borderColor: "rgba(255, 209, 102, 0.22)" }}
            className="flex h-16 shrink-0 items-center justify-between border-b"
          >
            <div className="flex items-center gap-2.5">
              <img
                src={siteConfig.logos.tracesTriangle}
                alt={BRAND.name}
                className="h-7 w-7 object-contain drop-shadow-[0_0_8px_rgba(255,209,102,0.4)]"
              />
              <div className="leading-none">
                <span
                  style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                  className="block text-sm font-bold tracking-[0.14em] text-[#FFD166]"
                >
                  {BRAND.name}
                </span>
                <span className="font-mono-hud mt-0.5 block text-[9px] font-semibold tracking-[0.18em] text-[#38BDF8] uppercase">
                  Odinforce Nav
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation sidebar"
              style={{ clipPath: "polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)" }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#FFD166]/35 bg-white/5 text-[#FFD166] transition-colors hover:border-[#38BDF8] hover:bg-[#38BDF8]/15 hover:text-[#38BDF8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="no-scrollbar flex flex-1 flex-col gap-1.5 overflow-y-auto py-4">
            {participant ? (
              <button
                type="button"
                onClick={() => {
                  onNavigatePage("dashboard");
                  onClose();
                }}
                style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
                className={`mb-2 flex h-10 w-full shrink-0 cursor-pointer items-center gap-3 border px-3.5 text-left text-xs font-bold tracking-[0.06em] uppercase transition-all ${
                  activePage === "dashboard"
                    ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#E0F2FE] shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                    : "border-[#38BDF8]/35 bg-white/5 text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                <span className="truncate">My Home ({participant.participantId})</span>
              </button>
            ) : null}

            {SIDEBAR_ITEMS.map((item, idx) => {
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
                  style={{ clipPath: "polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)" }}
                  className={`group flex h-10 w-full shrink-0 cursor-pointer items-center justify-between gap-2 border-l-2 px-3 text-left text-xs font-bold tracking-[0.08em] uppercase transition-all duration-150 ${
                    isActive
                      ? "border-l-[#FFD166] bg-gradient-to-r from-[#FFD166]/22 via-[#38BDF8]/12 to-transparent text-[#FFD166] shadow-[inset_0_0_14px_rgba(255,209,102,0.12)]"
                      : "border-l-transparent text-[#CBD5E1] hover:translate-x-1 hover:border-l-[#38BDF8] hover:bg-[#38BDF8]/10 hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive
                          ? "text-[#FFD166]"
                          : "text-[#38BDF8]/80 group-hover:text-[#38BDF8]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`font-mono-hud text-[10px] font-bold ${
                      isActive
                        ? "text-[#FFD166]"
                        : "text-[#64748B] group-hover:text-[#38BDF8]"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </nav>

          <div
            style={{ borderColor: "rgba(255, 209, 102, 0.22)" }}
            className="space-y-2 border-t py-4"
          >
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-[#FFD166]/30 bg-white/5 text-xs font-bold tracking-[0.08em] text-[#E2E8F0] uppercase transition-colors hover:border-[#38BDF8] hover:bg-[#38BDF8]/12 hover:text-white"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-4 w-4 text-[#FFD166]" aria-hidden="true" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
              className="flex h-10 w-full items-center justify-center gap-2 bg-[#FFD166] text-xs font-extrabold tracking-[0.08em] text-[#070414] uppercase shadow-[0_0_20px_rgba(255,209,102,0.3)] transition-all hover:brightness-110"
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
                style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
                className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-[#FF682E]/55 bg-[#FF682E]/15 text-xs font-bold tracking-[0.08em] text-[#FED7AA] uppercase transition-colors hover:bg-[#FF682E]/25"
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
                style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
                className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-[#38BDF8]/45 bg-[#38BDF8]/10 text-xs font-bold tracking-[0.08em] text-[#E0F2FE] uppercase transition-colors hover:border-[#38BDF8] hover:bg-[#38BDF8]/20"
              >
                <LogIn className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Participant Login</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
