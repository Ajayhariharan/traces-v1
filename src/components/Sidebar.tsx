import { useEffect } from "react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { phase3VisualConfig, visualConfig } from "@/config/visual";
import type { PageRoute } from "@/types/navigation";
import type { LoggedInParticipant } from "./LoginModal";

interface SidebarNavItem {
  page: PageRoute;
  label: string;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  { page: "special", label: "Special Appearance" },
  { page: "team", label: "Meet Our Team" },
  { page: "about", label: "About & Highlights" },
  { page: "sponsors", label: "Sponsors" },
  { page: "contact", label: "Stay, FAQs & Contact" },
];

const TOUR_ITEMS: SidebarNavItem[] = [
  ...SIDEBAR_ITEMS,
  { page: "venues", label: "Campus Venues" },
  { page: "register", label: "Registration & QR" },
];

export function Sidebar({
  guided = false,
  activePage,
  participant,
  open,
  onClose,
  onNavigatePage,
  onOpenLogin,
  onSignOut,
}: {
  activePage: PageRoute;
  guided?: boolean;
  participant: LoggedInParticipant | null;
  open: boolean;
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

  if (!open) return null;

  const useRealmMenu = visualConfig.livingBifrost && phase3VisualConfig.menuAnimations;

  return (
    <div aria-label="Navigation menu" className="fixed inset-0 z-50">
      {/* Click-outside atmospheric backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 ${useRealmMenu ? "bifrost-realm-backdrop" : "bg-black/75 backdrop-blur-lg sm:bg-black/28 sm:backdrop-blur-none"}`}
      />

      {/* Minimal borderless classic serif list anchored below the top-right toggle */}
      <aside
        id="traces-navigation-sidebar"
        aria-label="Navigation sidebar"
        className={`fixed top-18 right-5 z-10 flex flex-col items-end sm:top-22 sm:right-7 ${guided ? "max-h-[calc(100dvh-6rem)] overflow-y-auto px-2 py-1" : ""}`}
      >
        <nav className="flex flex-col items-end gap-3.5 text-right">
          {/* Register at the TOP of the list */}
          <a
            href={siteConfig.urls.registration}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            style={{
              backgroundImage: "linear-gradient(180deg, #fff1ba 0%, #ffd166 55%, #b98b3d 100%)",
              filter: "drop-shadow(0 2px 12px rgba(0, 0, 0, 0.95))",
              ...(useRealmMenu ? { animationDelay: "30ms" } : {}),
            }}
            className={`bg-clip-text font-display text-base font-extrabold tracking-[0.14em] text-transparent uppercase transition-opacity hover:opacity-80 sm:text-lg ${
              useRealmMenu ? "bifrost-realm-item" : ""
            }`}
          >
            Register for {BRAND.name}
          </a>

          {useRealmMenu ? <div className="bifrost-divider w-44 opacity-70" /> : null}

          {(guided ? TOUR_ITEMS : SIDEBAR_ITEMS).map((item, idx) => {
            const isActive = activePage === item.page;
            return (
              <button
                key={item.page}
                data-tour-route={item.page}
                type="button"
                onClick={() => {
                  onNavigatePage(item.page);
                  onClose();
                }}
                style={useRealmMenu ? { animationDelay: `${70 + idx * 45}ms` } : undefined}
                className={`cursor-pointer font-display text-base tracking-[0.12em] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-150 hover:-translate-x-1 sm:text-lg ${
                  useRealmMenu
                    ? `bifrost-realm-item ${isActive ? "bifrost-realm-item--active" : ""}`
                    : ""
                } ${
                  isActive
                    ? "font-bold text-[#39FFD1]"
                    : "font-semibold text-[#F2ECE1] hover:text-[#FFD580]"
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {useRealmMenu ? <div className="bifrost-divider w-36 opacity-60" /> : null}

          {/* Sign Out / Login directly BELOW Stay, FAQs & Contact */}
          {participant ? (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              style={useRealmMenu ? { animationDelay: `${70 + SIDEBAR_ITEMS.length * 45}ms` } : undefined}
              className={`mt-1 cursor-pointer font-display text-sm font-semibold tracking-[0.14em] text-[#D4B074] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-150 hover:-translate-x-1 hover:text-[#FFF1BA] sm:text-base ${
                useRealmMenu ? "bifrost-realm-item" : ""
              }`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              style={useRealmMenu ? { animationDelay: `${70 + SIDEBAR_ITEMS.length * 45}ms` } : undefined}
              className={`mt-1 cursor-pointer font-display text-sm font-semibold tracking-[0.14em] text-[#BFF0D5] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-150 hover:-translate-x-1 hover:text-white sm:text-base ${
                useRealmMenu ? "bifrost-realm-item" : ""
              }`}
            >
              Participant Login
            </button>
          )}
        </nav>
      </aside>
    </div>
  );
}
