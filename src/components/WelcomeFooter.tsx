import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { TracesWordmark } from "@/components/brand/TracesWordmark";
import { siteConfig } from "@/config/site";
import { visitData } from "@/data/visit";
import type { PageRoute } from "@/types/navigation";

export function WelcomeFooter({
  onNavigatePage,
  transparentTop = false,
  watermarkOnly = false,
}: {
  onNavigatePage?: (page: PageRoute) => void;
  transparentTop?: boolean;
  watermarkOnly?: boolean;
}) {
  return (
    <footer
      id="welcome-footer"
      className={`relative z-20 overflow-x-clip text-center ${
        watermarkOnly
          ? "-mt-14 min-h-[150px] pt-2 pb-14 sm:-mt-16 sm:min-h-[180px] sm:pt-4 sm:pb-16"
          : transparentTop
            ? "pt-6 pb-[calc(4rem+max(1rem,env(safe-area-inset-bottom)))] sm:pt-8 sm:pb-24 xl:pb-2.5"
            : "pt-12 pb-12 sm:pt-14 sm:pb-14"
      }`}
      style={{
        backgroundImage: transparentTop
          ? "linear-gradient(to bottom, rgba(2, 4, 8, 0) 0%, rgba(4, 7, 9, 0.72) 34%, rgba(5, 8, 8, 0.92) 70%, #040606 100%)"
          : "linear-gradient(to bottom, #000000 0%, #060807 40%, #040606 100%)",
      }}
    >
      {/* Giant subtle geometric TRACES watermark flush at bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex items-end justify-center overflow-x-clip pt-12"
      >
        <TracesWordmark className="w-[min(96vw,1080px)] translate-y-[10%]" />
      </div>

      {watermarkOnly ? null : (
        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 sm:px-8">
        {/* Social / Quick Links Icon Row */}
        <div className="flex items-center justify-center gap-6 text-[#D8DEE0]">
          <a
            href={siteConfig.contact.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="transition hover:scale-110 hover:text-[#6EE7B7]"
          >
            <Instagram className="h-5 w-5" />
          </a>
          <a
            href={`mailto:${siteConfig.contact.email}`}
            aria-label="Email"
            className="transition hover:scale-110 hover:text-[#D4B074]"
          >
            <Mail className="h-5 w-5" />
          </a>
          <a
            href={siteConfig.contact.enquiryPhone.tel}
            aria-label="Phone"
            className="transition hover:scale-110 hover:text-[#6EE7B7]"
          >
            <Phone className="h-5 w-5" />
          </a>
          <a
            href={visitData.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Thiagarajar College of Engineering on Google Maps"
            className="transition hover:scale-110 hover:text-[#D4B074]"
          >
            <MapPin className="h-5 w-5" />
          </a>
        </div>

        <div className="mt-3 flex flex-col items-center">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-px w-5 bg-gradient-to-r from-transparent to-[#D4B074]/70 sm:w-8"
            />
            <p className="font-mono-hud text-[8.5px] font-semibold tracking-[0.28em] text-[#A9B8B1] uppercase sm:text-[9px]">
              Enquiry Desk
            </p>
            <span
              aria-hidden="true"
              className="h-px w-5 bg-gradient-to-l from-transparent to-[#D4B074]/70 sm:w-8"
            />
          </div>

          <a
            href={siteConfig.contact.enquiryPhone.tel}
            className="mt-1.5 whitespace-nowrap font-display text-base font-bold tracking-widest text-[#F3CE87] transition-colors hover:text-[#6EE7B7] sm:text-lg md:text-xl"
          >
            {siteConfig.contact.enquiryPhone.display}
          </a>
        </div>
      </div>
      )}
    </footer>
  );
}
