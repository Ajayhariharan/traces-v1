import { useEffect, useRef, useState } from "react";
import { Check, Copy, Instagram, Mail, MapPin, Phone, PhoneCall, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { visualConfig } from "@/config/visual";
import { visitData } from "@/data/visit";

export function HelplineButton({
  onJumpToContact,
}: {
  onJumpToContact: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<"phone" | "email" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [open]);

  const handleCopy = async (value: string, field: "phone" | "email") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div ref={containerRef} className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-40 sm:bottom-5 sm:left-5">
      {open ? (
        <div
          role="dialog"
          aria-label={`${BRAND.name} Official Helpline`}
          className={
            visualConfig.livingBifrost
              ? "bifrost-modal-surface relative mb-3 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden sm:w-[370px]"
              : "relative mb-3 w-[380px] max-w-[calc(100vw-2rem)] drop-shadow-[0_24px_48px_rgba(0,0,0,0.88)] sm:w-[410px]"
          }
        >
          {visualConfig.livingBifrost ? (
            <>
              <span aria-hidden="true" className="bifrost-corner bifrost-corner--tl" />
              <span aria-hidden="true" className="bifrost-corner bifrost-corner--tr" />
              <span aria-hidden="true" className="bifrost-corner bifrost-corner--bl" />
              <span aria-hidden="true" className="bifrost-corner bifrost-corner--br" />
            </>
          ) : (
            <img
              src="/brand/login-runestone.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
            />
          )}
          <div className={visualConfig.livingBifrost ? "relative z-10 px-5 py-5" : "relative z-10 px-[19%] py-[18%]"}>
            <div className="flex items-start justify-between gap-2 border-b border-[#D4B074]/30 pb-2.5">
              <div>
                <p className="font-mono-hud text-[9.5px] font-semibold tracking-[0.18em] text-[#D4B074] uppercase">
                  Official Helpline
                </p>
                <p className="font-display mt-0.5 text-sm font-bold text-[#F2ECE1]">
                  {BRAND.name} Support Desk
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close helpline panel"
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-black/40 text-[#CFD9D2] hover:border-[#6EE7B7] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#A1D0B5]/25 bg-[#071011]/82 px-3 py-2">
                <a
                  href={siteConfig.contact.enquiryPhone.tel}
                  className="flex min-w-0 items-center gap-2 font-mono-hud font-semibold text-[#BFF0D5] hover:underline"
                >
                  <PhoneCall className="h-3.5 w-3.5 shrink-0 text-[#6EE7B7]" />
                  <span className="truncate">{siteConfig.contact.enquiryPhone.display}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(siteConfig.contact.enquiryPhone.display, "phone")}
                  aria-label="Copy helpline phone number"
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/15 text-[#CFD9D2] hover:border-[#6EE7B7]"
                >
                  {copiedField === "phone" ? (
                    <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#A1D0B5]/25 bg-[#071011]/82 px-3 py-2">
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex min-w-0 items-center gap-2 text-[#CFD9D2] hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#D4B074]" />
                  <span className="truncate">{siteConfig.contact.email}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(siteConfig.contact.email, "email")}
                  aria-label="Copy official email"
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/15 text-[#CFD9D2] hover:border-[#D4B074]"
                >
                  {copiedField === "email" ? (
                    <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-[#D4B074]/25 pt-2.5 text-[10.5px]">
                <div className="flex items-center gap-3.5 text-[#D8DEE0]">
                  <a
                    href={siteConfig.contact.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="transition hover:scale-110 hover:text-[#6EE7B7]"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    aria-label="Email"
                    className="transition hover:scale-110 hover:text-[#D4B074]"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                  <a
                    href={siteConfig.contact.enquiryPhone.tel}
                    aria-label="Phone"
                    className="transition hover:scale-110 hover:text-[#6EE7B7]"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={visitData.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open Thiagarajar College of Engineering on Google Maps"
                    className="transition hover:scale-110 hover:text-[#D4B074]"
                  >
                    <MapPin className="h-4 w-4" />
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onJumpToContact();
                  }}
                  className="cursor-pointer font-semibold text-[#6EE7B7] hover:underline"
                >
                  Stay &amp; FAQ →
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Frosted Glass Antique Bronze & Jade Helpline Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
        title={`Helpline: ${siteConfig.contact.enquiryPhone.display}`}
        style={{
          background:
            "linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(16, 36, 40, 0.56) 60%, rgba(255, 255, 255, 0.08) 100%)",
          boxShadow:
            "0 14px 30px -8px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.28)",
        }}
        className="group flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-full border border-[#D4B074]/45 text-[#F2ECE1] backdrop-blur-2xl transition-all duration-150 hover:scale-105 hover:border-[#6EE7B7]/70 active:scale-95 sm:h-[54px] sm:w-[54px]"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <PhoneCall className="h-5 w-5 text-[#BFF0D5] transition-colors group-hover:text-[#F2ECE1]" />
        )}
      </button>
    </div>
  );
}
