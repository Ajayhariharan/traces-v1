import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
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
      className={`relative z-20 overflow-hidden text-center ${
        watermarkOnly
          ? "-mt-14 min-h-[150px] pt-2 pb-14 sm:-mt-16 sm:min-h-[180px] sm:pt-4 sm:pb-16"
          : "pt-16 pb-24 sm:pt-20 sm:pb-24"
      }`}
      style={{
        backgroundImage: transparentTop
          ? "linear-gradient(to bottom, rgba(4, 8, 10, 0) 0%, rgba(5, 9, 10, 0.68) 28%, rgba(6, 8, 7, 0.94) 62%, #060807 100%)"
          : "linear-gradient(to bottom, #000000 0%, #060807 40%, #060807 100%)",
      }}
    >
      {/* Giant subtle medieval serif watermark stretching behind the footer content */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 -translate-y-1/2 select-none px-2 text-center font-display text-[clamp(2.25rem,13.5vw,13rem)] leading-none font-black tracking-[0.04em] whitespace-nowrap text-white/[0.06] uppercase ${
          watermarkOnly ? "top-1/2" : "top-[56%]"
        }`}
      >
        TRACES’27
      </span>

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
          {onNavigatePage ? (
            <button
              type="button"
              onClick={() => onNavigatePage("contact")}
              aria-label="Campus & Stay"
              className="cursor-pointer transition hover:scale-110 hover:text-[#D4B074]"
            >
              <MapPin className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        {/* Credits Line: The Mortals Behind the Myth — AJAY × GOKUL */}
        <div className="mt-6 flex flex-col items-center">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-px w-8 bg-gradient-to-r from-transparent to-[#D4B074]/70 sm:w-12"
            />
            <p className="font-mono-hud text-[10px] font-semibold tracking-[0.34em] text-[#A9B8B1] uppercase sm:text-[11px]">
              The Mortals Behind the Myth
            </p>
            <span
              aria-hidden="true"
              className="h-px w-8 bg-gradient-to-l from-transparent to-[#D4B074]/70 sm:w-12"
            />
          </div>

          <p className="mt-2.5 flex items-center justify-center gap-3 font-display text-2xl font-black tracking-[0.2em] uppercase sm:gap-4 sm:text-3xl md:text-[2.15rem]">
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
              className="font-sans text-xl font-light text-[#6EE7B7] sm:text-2xl"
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
