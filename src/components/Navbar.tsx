import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

export function Navbar({
  pageTitle,
  sidebarOpen,
  onOpenSidebar,
  onNavigateHome,
}: {
  pageTitle?: string;
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
  onNavigateHome: () => void;
}) {
  return (
    <header
      style={{ backgroundColor: "transparent" }}
      className={`safe-top-pad fixed inset-x-0 top-0 w-full ${sidebarOpen ? "z-[60]" : "z-40"}`}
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
                className="truncate bg-clip-text text-lg font-black tracking-[0.12em] text-transparent uppercase sm:text-2xl lg:text-[1.75rem]"
              >
                {pageTitle}
              </span>
            </>
          ) : null}
        </div>

        {/* Top-Right Fixed: Forged Runic 3-Line Sidebar Button (morphs into X when open) */}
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
    </header>
  );
}
