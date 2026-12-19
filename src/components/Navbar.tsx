import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { announcementsData } from "@/data/announcements";
import { eventsData } from "@/data/events";
import type { PageRoute } from "@/types/navigation";
import { Marquee } from "./Marquee";

export function Navbar({
  sidebarOpen,
  onOpenSidebar,
  onNavigateHome,
  onNavigatePage,
  onOpenLogin,
}: {
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
  onNavigateHome: () => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  return (
    <header
      style={{ backgroundColor: "var(--bg-nav)" }}
      className="fixed inset-x-0 top-0 z-40 w-full"
    >
      {/* Top Continuous Announcement Ticker (ported from old Next.js server) */}
      <div
        role="region"
        aria-label="Official festival announcements"
        className="top-marquee-bar px-3 py-1 text-xs font-medium"
      >
        <Marquee>
          <button
            type="button"
            onClick={() => onNavigatePage("events")}
            className="marquee-item-primary inline-flex cursor-pointer items-center gap-2 transition-colors"
          >
            <span className="marquee-pill-gold rounded-full px-2 py-0.5 font-serif text-[11px] font-extrabold italic">
              {BRAND.name}
            </span>
            <span>
              {siteConfig.dates.display} · {siteConfig.collegeShort}, Madurai
            </span>
          </button>

          {announcementsData.map((ann) => {
            const href = ann.linkHref;
            const isExternal = Boolean(href && href.startsWith("http"));
            if (isExternal && href) {
              return (
                <a
                  key={ann.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="marquee-item-primary inline-flex items-center gap-1.5 transition-colors hover:underline"
                >
                  <span className="marquee-pill-notice rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                    Notice
                  </span>
                  <span>{ann.title}</span>
                </a>
              );
            }
            return (
              <button
                key={ann.id}
                type="button"
                onClick={() => onNavigatePage("about")}
                className="marquee-item-primary inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:underline"
              >
                <span className="marquee-pill-notice rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                  Notice
                </span>
                <span>{ann.title}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onNavigatePage("events")}
            className="marquee-item-muted cursor-pointer transition-colors hover:underline"
          >
            Prizes TBA across {eventsData.length} Competitions
          </button>

          <a
            href={siteConfig.urls.registration}
            target="_blank"
            rel="noopener noreferrer"
            className="marquee-item-gold transition-colors hover:underline"
          >
            {siteConfig.registrationFee.note} · Deadline {siteConfig.registrationDeadline.display}
          </a>

          <button
            type="button"
            onClick={onOpenLogin}
            className="marquee-item-aqua cursor-pointer transition-colors hover:underline"
          >
            Participant Login (ID &amp; Phone / DOB) Ready
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage("team")}
            className="marquee-item-muted cursor-pointer transition-colors hover:underline"
          >
            Accommodation Desk: {siteConfig.contact.enquiryPhone.display}
          </button>
        </Marquee>
      </div>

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

        {/* Top-Right Fixed: Borderless 3-Line Sidebar Button */}
        <button
          type="button"
          aria-label="Open navigation sidebar"
          aria-expanded={sidebarOpen}
          aria-controls="traces-navigation-sidebar"
          onClick={onOpenSidebar}
          className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-transparent text-white transition-colors hover:text-[#C99A3E] sm:h-14 sm:w-14"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="h-9 w-9 sm:h-10 sm:w-10"
          >
            <rect x="3" y="4.6" width="18" height="2.8" rx="1.4" />
            <rect x="9" y="10.6" width="12" height="2.8" rx="1.4" />
            <rect x="15" y="16.6" width="6" height="2.8" rx="1.4" />
          </svg>
        </button>
      </div>
    </header>
  );
}
