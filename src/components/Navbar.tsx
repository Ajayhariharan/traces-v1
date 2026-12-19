import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { PageRoute } from "@/types/navigation";

export function Navbar({
  sidebarOpen,
  onOpenSidebar,
  onNavigateHome,
}: {
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
  onNavigateHome: () => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  return (
    <header
      style={{ backgroundColor: "transparent" }}
      className="fixed inset-x-0 top-0 z-40 w-full"
    >
      <div className="flex h-16 w-full items-center justify-between gap-2 px-4 sm:h-20 sm:px-6">
        {/* Top-Left Fixed: TRACES Triangle Logo Alone */}
        <button
          type="button"
          onClick={onNavigateHome}
          aria-label={`${BRAND.name} home`}
          className="flex shrink-0 cursor-pointer items-center"
        >
          <img
            src={siteConfig.logos.tracesTriangle}
            alt={BRAND.name}
            className="h-14 w-14 object-contain sm:h-16 sm:w-16"
          />
        </button>

        {/* Top-Right Fixed: Thor / Odinforce Angled Menu Button */}
        <button
          type="button"
          aria-label="Open navigation sidebar"
          aria-expanded={sidebarOpen}
          aria-controls="traces-navigation-sidebar"
          onClick={onOpenSidebar}
          style={{
            clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)",
          }}
          className="group relative inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center border border-[#FFD166]/45 bg-[#090615]/80 text-[#FFD166] shadow-[0_0_18px_rgba(56,189,248,0.18)] backdrop-blur-md transition-all duration-200 hover:border-[#38BDF8] hover:bg-[#101833]/90 hover:text-[#38BDF8] hover:shadow-[0_0_24px_rgba(56,189,248,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD166] sm:h-12 sm:w-14"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="h-6 w-6 transition-transform duration-200 group-hover:scale-105 sm:h-7 sm:w-7"
          >
            <rect x="3" y="4.8" width="18" height="2.6" rx="1.2" />
            <rect x="8.5" y="10.7" width="12.5" height="2.6" rx="1.2" />
            <rect x="14" y="16.6" width="7" height="2.6" rx="1.2" />
          </svg>
        </button>
      </div>
    </header>
  );
}
