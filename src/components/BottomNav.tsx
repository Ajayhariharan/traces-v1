import { useState } from "react";
import {
  Calendar,
  ChevronRight,
  Compass,
  Flame,
  Home,
  LayoutGrid,
  ShoppingBag,
  Trophy,
  User,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import type { PageRoute } from "@/types/navigation";

interface BottomNavItem {
  id: "home" | "events" | "clubs" | "schedule" | "cart" | "results" | "profile";
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: BottomNavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "events", label: "Missions", icon: Compass },
  { id: "clubs", label: "Realms", icon: Flame },
  { id: "schedule", label: "2-Day Schedule", icon: Calendar },
  { id: "cart", label: "Cart", icon: ShoppingBag },
  { id: "results", label: "Results", icon: Trophy },
  { id: "profile", label: "Profile", icon: User },
];

function getActiveIndex(page: PageRoute): number {
  if (page === "home") return 0;
  if (page === "events") return 1;
  if (page === "clubs") return 2;
  if (page === "schedule") return 3;
  if (page === "cart") return 4;
  if (page === "results") return 5;
  if (page === "dashboard") return 6;
  return -1;
}

export function BottomNav({
  activePage,
  participant,
  cartCount = 0,
  onNavigatePage,
  onOpenLogin,
}: {
  activePage: PageRoute;
  participant: LoggedInParticipant | null;
  cartCount?: number;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [hidden, setHidden] = useState(false);
  const activeIdx = getActiveIndex(activePage);
  const slotWidth = 100 / NAV_ITEMS.length;

  const handleSelect = (item: BottomNavItem) => {
    if (item.id === "profile") {
      if (participant) onNavigatePage("dashboard");
      else onOpenLogin();
      return;
    }
    onNavigatePage(item.id);
  };

  if (hidden) {
    return (
      <nav
        aria-label="Primary navigation toggle"
        className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 sm:right-5 sm:bottom-5"
      >
        <button
          type="button"
          onClick={() => setHidden(false)}
          aria-label="Show navigation bar"
          title="Show navigation bar"
          style={{
            background:
              "linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(16, 36, 40, 0.56) 60%, rgba(255, 255, 255, 0.08) 100%)",
            boxShadow:
              "0 14px 30px -8px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.28)",
          }}
          className="flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-full border border-white/20 text-[#F8FAFC] backdrop-blur-2xl transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="pointer-events-none fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center sm:right-5 sm:bottom-5"
    >
      <div
        style={{
          background:
            "linear-gradient(135deg, rgba(255, 255, 255, 0.11) 0%, rgba(16, 36, 40, 0.46) 55%, rgba(255, 255, 255, 0.06) 100%)",
          boxShadow:
            "0 20px 44px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 -1px 0 rgba(255, 255, 255, 0.08)",
        }}
        className="pointer-events-auto flex h-[52px] items-center gap-0.5 rounded-full border border-white/18 p-1 backdrop-blur-2xl sm:h-[62px] sm:gap-1 sm:p-1.5"
      >
        <div className="relative h-full w-[min(308px,calc(100vw-7.75rem))] sm:w-[392px]">
          {/* Sliding frosted glass active pill (hidden on sidebar-only pages) */}
          {activeIdx >= 0 ? (
            <div
              aria-hidden="true"
              style={{
                width: `${slotWidth}%`,
                transform: `translateX(${activeIdx * 100}%)`,
                transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
                background:
                  "linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.11) 100%)",
                boxShadow:
                  "inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 6px 18px rgba(0, 0, 0, 0.28)",
              }}
              className="absolute inset-y-0 left-0 rounded-full"
            />
          ) : null}

          {/* 7 Equal Glass Icon Tabs */}
          <ul className="relative z-10 grid h-full grid-cols-7">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = idx === activeIdx;
              const Icon = item.icon;
              const showBadge = item.id === "cart" && participant && cartCount > 0;
              return (
                <li key={item.id} className="flex h-full items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    aria-label={item.label}
                    title={item.label}
                    aria-current={isActive ? "page" : undefined}
                    className="relative flex h-full w-full cursor-pointer items-center justify-center rounded-full transition-transform duration-150 active:scale-95"
                  >
                    <span className="relative inline-flex items-center justify-center">
                      <Icon
                        className={`h-[19px] w-[19px] transition-all duration-200 sm:h-[21px] sm:w-[21px] ${
                          isActive
                            ? "scale-105 text-[#F8FAFC] drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]"
                            : "text-[#CBD5E1]/72 hover:text-[#F8FAFC]"
                        }`}
                        strokeWidth={isActive ? 2.25 : 1.75}
                      />
                      {showBadge ? (
                        <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full border border-white/25 bg-[#0F6B56]/95 px-1 font-mono-hud text-[9px] font-bold text-white shadow">
                          {cartCount}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Hide / Collapse Nav Button */}
        <button
          type="button"
          onClick={() => setHidden(true)}
          aria-label="Hide navigation bar"
          title="Hide navigation bar"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/8 text-[#CBD5E1] transition-colors hover:bg-white/16 hover:text-white sm:h-9 sm:w-9"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
