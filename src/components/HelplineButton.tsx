import { useEffect, useRef, useState } from "react";
import { Check, Copy, Instagram, Mail, MessageCircle, PhoneCall, X } from "lucide-react";
import { DEFAULT_ACCOMMODATION_CONFIG } from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";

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
    <div ref={containerRef} className="fixed bottom-5 left-5 z-40">
      {open ? (
        <div
          role="dialog"
          aria-label={`${BRAND.name} Official Helpline`}
          className="hud-panel hud-panel-gold mb-3 w-[288px] max-w-[calc(100vw-2.5rem)] rounded-xl p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="font-mono-hud text-[10px] font-semibold tracking-wider text-[#C99A3E] uppercase">
                Official Helpline
              </p>
              <p className="font-display mt-0.5 text-sm font-bold text-white">
                {BRAND.name} Support Desk
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close helpline panel"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#C99A3E]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080B12]/70 px-3 py-2">
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="flex min-w-0 items-center gap-2 font-mono-hud font-semibold text-[#C99A3E] hover:underline"
              >
                <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{siteConfig.contact.enquiryPhone.display}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.enquiryPhone.display, "phone")}
                aria-label="Copy helpline phone number"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 text-[#CBD5E1] hover:border-[#C99A3E]"
              >
                {copiedField === "phone" ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080B12]/70 px-3 py-2">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="flex min-w-0 items-center gap-2 text-[#CBD5E1] hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
                <span className="truncate">{siteConfig.contact.email}</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.contact.email, "email")}
                aria-label="Copy official email"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 text-[#CBD5E1] hover:border-[#60A5FA]"
              >
                {copiedField === "email" ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#C99A3E] px-3 text-xs font-semibold text-[#0B1120]"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Call Now</span>
              </a>
              <a
                href={DEFAULT_ACCOMMODATION_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#2DD4BF]/50 bg-[#2DD4BF]/10 px-3 text-xs font-semibold text-[#2DD4BF]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
              <a
                href={siteConfig.contact.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] hover:text-white"
              >
                <Instagram className="h-3.5 w-3.5 text-[#C99A3E]" />
                <span>{siteConfig.contact.instagram.handle}</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onJumpToContact();
                }}
                className="font-semibold text-[#60A5FA] hover:underline"
              >
                Contact &amp; FAQ →
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Minimalist Gold Circular Helpline Button (matches uploaded reference) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
        title={`Helpline: ${siteConfig.contact.enquiryPhone.display}`}
        style={{ backgroundColor: "var(--bg-surface)" }}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C99A3E]/80 text-[#C99A3E] shadow-lg hover:border-[#C99A3E]"
      >
        {open ? <X className="h-5 w-5" /> : <PhoneCall className="h-5 w-5" />}
      </button>
    </div>
  );
}
