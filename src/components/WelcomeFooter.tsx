import { Instagram, Mail, MapPin, Phone } from "lucide-react";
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
            ? "pt-6 pb-2 sm:pt-8 sm:pb-2.5"
            : "pt-12 pb-12 sm:pt-14 sm:pb-14"
      }`}
      style={{
        backgroundImage: transparentTop
          ? "linear-gradient(to bottom, rgba(2, 4, 8, 0) 0%, rgba(4, 7, 9, 0.72) 34%, rgba(5, 8, 8, 0.92) 70%, #040606 100%)"
          : "linear-gradient(to bottom, #000000 0%, #060807 40%, #040606 100%)",
      }}
    >
      {/* Giant subtle medieval serif watermark flush at bottom with smooth dark fade and no top cutoff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex items-end justify-center overflow-x-clip pt-12"
      >
        <span className="translate-y-[10%] select-none px-2 text-center font-display text-[clamp(2.25rem,13.5vw,10.5rem)] leading-none font-black tracking-[0.04em] whitespace-nowrap uppercase bg-gradient-to-b from-white/[0.11] via-white/[0.05] to-white/[0.01] bg-clip-text text-transparent">
          TRACES’27
        </span>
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

        {/* Credits Line: The Mortals Behind the Myth — AJAY × GOKUL */}
        <div className="mt-3 flex flex-col items-center">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-px w-5 bg-gradient-to-r from-transparent to-[#D4B074]/70 sm:w-8"
            />
            <p className="font-mono-hud text-[8.5px] font-semibold tracking-[0.28em] text-[#A9B8B1] uppercase sm:text-[9px]">
              The Mortals Behind the Myth
            </p>
            <span
              aria-hidden="true"
              className="h-px w-5 bg-gradient-to-l from-transparent to-[#D4B074]/70 sm:w-8"
            />
          </div>

          <p className="mt-1.5 flex items-center justify-center gap-2 font-display text-base font-black tracking-[0.18em] uppercase sm:gap-2.5 sm:text-lg md:text-xl">
            <span
              style={{
                backgroundImage:
                  "linear-gradient(180deg, #FFF7DC 0%, #E4C076 48%, #9B7436 100%)",
                WebkitBackgroundClip: "text",
                color: "transparent",
                filter:
                  "drop-shadow(0 4px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px rgba(212, 176, 116, 0.36))",
              }}
            >
              Ajay
            </span>
            <span
              aria-hidden="true"
              className="font-sans text-sm font-light text-[#6EE7B7] sm:text-base"
              style={{
                textShadow:
                  "0 0 14px rgba(110, 231, 183, 0.85), 0 0 28px rgba(15, 107, 86, 0.55)",
              }}
            >
              ×
            </span>
            <span
              style={{
                backgroundImage:
                  "linear-gradient(180deg, #FFF7DC 0%, #E4C076 48%, #9B7436 100%)",
                WebkitBackgroundClip: "text",
                color: "transparent",
                filter:
                  "drop-shadow(0 4px 18px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 18px rgba(212, 176, 116, 0.36))",
              }}
            >
              Gokul
            </span>
          </p>
        </div>
      </div>
      )}
    </footer>
  );
}
