import { Award, Handshake, Mail, PhoneCall, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { PageRoute } from "@/types/navigation";

interface SponsorItem {
  name: string;
  tagline: string;
  tier: "Title" | "Platinum" | "Gold" | "Supporting";
  logoUrl?: string;
  website?: string;
}

const SPONSOR_TIERS: {
  tier: SponsorItem["tier"];
  heading: string;
  badgeCls: string;
  items: SponsorItem[];
}[] = [
  {
    tier: "Title",
    heading: "Title Sponsor",
    badgeCls: "border-[#FFD166]/60 bg-[#FFD166]/12 text-[#FFD166]",
    items: [
      {
        name: "Title Partner Slot",
        tagline: `Headline Patron of ${BRAND.name} · Coming Soon`,
        tier: "Title",
      },
    ],
  },
  {
    tier: "Platinum",
    heading: "Platinum Partners",
    badgeCls: "border-[#6EE7B7]/50 bg-[#0f6b56]/25 text-[#BFF0D5]",
    items: [
      {
        name: "Platinum Partner I",
        tagline: "Main Stage & Cultural Cluster Patron",
        tier: "Platinum",
      },
      {
        name: "Platinum Partner II",
        tagline: "Hospitality & Visiting Contingents Partner",
        tier: "Platinum",
      },
    ],
  },
  {
    tier: "Gold",
    heading: "Gold Sponsors",
    badgeCls: "border-[#D4B074]/50 bg-[#D4B074]/12 text-[#F1D38D]",
    items: [
      {
        name: "Gold Sponsor I",
        tagline: "Fine Arts & Literary Patron",
        tier: "Gold",
      },
      {
        name: "Gold Sponsor II",
        tagline: "Photography & Visual Arts Partner",
        tier: "Gold",
      },
      {
        name: "Gold Sponsor III",
        tagline: "Music & Dance Trophy Partner",
        tier: "Gold",
      },
    ],
  },
  {
    tier: "Supporting",
    heading: "Supporting & Media Partners",
    badgeCls: "border-white/20 bg-white/5 text-[#CFD9D2]",
    items: [
      {
        name: "Digital & Campus Media",
        tagline: "Official Outreach Partner",
        tier: "Supporting",
      },
      {
        name: "Food & Refreshments",
        tagline: "Campus Arena Partner",
        tier: "Supporting",
      },
      {
        name: "Merchandise & Print",
        tagline: "Official Kits & Badges Partner",
        tier: "Supporting",
      },
    ],
  },
];

export function SponsorsPage({
  onNavigatePage,
}: {
  onNavigatePage: (page: PageRoute) => void;
}) {
  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-10">
        {/* Intro Banner */}
        <section className="hud-panel hud-panel-gold rounded-2xl p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B074]/55 bg-[#0f6b56]/20 text-[#FFD166]">
            <Handshake className="h-7 w-7" />
          </div>
          <p className="mt-4 font-mono-hud text-[11px] font-bold tracking-[0.22em] text-[#6EE7B7] uppercase">
            Patrons &amp; Partners · {siteConfig.dates.displayShort}
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-[#F2ECE1] sm:text-4xl">
            Sponsors of {BRAND.name}
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#CFD9D2]">
            {BRAND.name} is made possible by organisations and patrons supporting collegiate art,
            music, theatre, literature, and cultural exchange at {siteConfig.college}.
          </p>
        </section>

        {/* Sponsor Tiers */}
        <div className="space-y-8">
          {SPONSOR_TIERS.map((group) => (
            <section key={group.tier} className="space-y-4">
              <div className="flex items-center gap-3">
                <Award className="h-4 w-4 text-[#D4B074]" />
                <h2 className="font-display text-lg font-bold tracking-wider text-[#F2ECE1] uppercase sm:text-xl">
                  {group.heading}
                </h2>
                <div className="h-px flex-1 bg-gradient-to-r from-[#D4B074]/40 to-transparent" />
              </div>

              <div
                className={`grid gap-4 ${
                  group.tier === "Title"
                    ? "grid-cols-1"
                    : group.tier === "Platinum"
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {group.items.map((sp) => (
                  <article
                    key={sp.name}
                    className={`hud-panel flex flex-col items-center justify-center rounded-2xl p-6 text-center transition hover:border-[#D4B074]/65 ${
                      group.tier === "Title" ? "py-10" : ""
                    }`}
                  >
                    {sp.logoUrl ? (
                      <img
                        src={sp.logoUrl}
                        alt={sp.name}
                        className="mb-4 h-16 w-auto object-contain"
                      />
                    ) : (
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4B074]/35 bg-[#071011]/85 text-[#D4B074]">
                        <Sparkles className="h-5 w-5" />
                      </div>
                    )}
                    <span
                      className={`rounded-full border px-3 py-0.5 font-mono-hud text-[10px] font-bold tracking-wider uppercase ${group.badgeCls}`}
                    >
                      {sp.tier} Partner
                    </span>
                    <h3 className="font-display mt-3 text-lg font-bold text-[#F2ECE1] sm:text-xl">
                      {sp.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{sp.tagline}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Partner With Us CTA */}
        <section className="hud-panel rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <p className="font-mono-hud text-[10px] font-bold tracking-[0.2em] text-[#6EE7B7] uppercase">
                Sponsorship Enquiries
              </p>
              <h2 className="font-display text-xl font-bold text-[#F2ECE1] sm:text-2xl">
                Want to Partner With {BRAND.name}?
              </h2>
              <p className="text-sm text-[#CFD9D2]">
                Reach our organising desk for title, cluster, stage, or merchandise sponsorship
                decks.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${siteConfig.contact.email}?subject=TRACES%2027%20Sponsorship%20Enquiry`}
                className="glow-btn-assemble inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold"
              >
                <Mail className="h-4 w-4" />
                <span>Email Us</span>
              </a>
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4B074]/45 bg-[#071011]/80 px-4 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
              >
                <PhoneCall className="h-4 w-4 text-[#6EE7B7]" />
                <span>{siteConfig.contact.enquiryPhone.display}</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigatePage("contact")}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-[#CFD9D2] hover:border-[#D4B074]"
              >
                Stay &amp; Contact →
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
