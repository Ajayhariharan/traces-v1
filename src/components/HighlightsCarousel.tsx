import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BRAND } from "@/config/brand";
import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import type { PageRoute } from "@/types/navigation";

interface HighlightSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  categorySlug?: string;
  page?: PageRoute;
  externalUrl?: string;
}

export function HighlightsCarousel({
  categoryCounts,
  onFilterCategory,
  onNavigatePage,
}: {
  categoryCounts: Record<string, number>;
  onFilterCategory: (slug: string) => void;
  onNavigatePage: (page: PageRoute) => void;
}) {
  const slides: HighlightSlide[] = [
    {
      id: "music-dance",
      eyebrow: `${categoryCounts["music-and-dance"] ?? 0} Competitions`,
      title: "Music & Dance",
      description:
        "From Classical & Folk ensembles to Western Solo (GROOVEX) and Group Choreography — live vocals and stage energy at KS and Open Auditoriums.",
      ctaLabel: "View Music & Dance",
      categorySlug: "music-and-dance",
    },
    {
      id: "theatre-stage",
      eyebrow: `${categoryCounts["theatre-and-stage"] ?? 0} Competitions`,
      title: "Theatre & Stage Performances",
      description:
        "Monoact (One Man Show), Street Play, and MIME bringing bold narrative performances to TCE stages across both festival days.",
      ctaLabel: "View Theatre & Stage",
      categorySlug: "theatre-and-stage",
    },
    {
      id: "fine-arts",
      eyebrow: `${categoryCounts["fine-arts"] ?? 0} Competitions`,
      title: "Fine Arts & Photography",
      description:
        "Visual craft spanning Charcoal Painting, Soap Carving, Face Painting, Glass Painting, Mehandi, Vegetable Carving, and 3 Pic Story.",
      ctaLabel: "View Fine Arts",
      categorySlug: "fine-arts",
    },
    {
      id: "literary",
      eyebrow: `${categoryCounts["literary-competitions"] ?? 0} Competitions`,
      title: "Literary Competitions",
      description:
        "Debate, Creative Writing, Movie Verse, and மண் வாசனை celebrating Tamil and English oratory, wit, and storytelling.",
      ctaLabel: "View Literary Events",
      categorySlug: "literary-competitions",
    },
    {
      id: "other-events",
      eyebrow: `${categoryCounts["other-competitions"] ?? 0} Competitions`,
      title: "Other Competitions",
      description:
        "Think Like Eleven and Connect X quiz rounds testing quick recall, teamwork, and calm under pressure.",
      ctaLabel: "View Other Competitions",
      categorySlug: "other-competitions",
    },
    {
      id: "proshows-stage",
      eyebrow: "Main Stage Evenings",
      title: "DJ / Concert & Valedictory",
      description:
        "Converge at the Main Stage on Day 1 evening (4:30 – 7:30 PM) for music celebrations and return Day 2 for the Valedictory Ceremony.",
      ctaLabel: "View 2-Day Schedule",
      page: "schedule",
    },
    {
      id: "participant-pass",
      eyebrow: `${REGISTRATION_FEE_DISPLAY} · All Events`,
      title: `Permanent ${BRAND.name} ID & Personal Pass`,
      description:
        "Register online, receive your permanent TB/TG/TU or TRACES27 Participant ID, and view your registered events and QR pass inside Profile.",
      ctaLabel: "Open Registration Form",
      externalUrl: siteConfig.urls.registration,
    },
  ];

  const [index, setIndex] = useState(0);
  const current = slides[index] ?? slides[0]!;
  const goPrev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Festival highlights" className="w-full">
      <div className="hud-panel rounded-2xl p-6 text-left sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-hud text-xs font-semibold tracking-wider text-[#38BDF8] uppercase">
            {current.eyebrow}
          </span>
          <span className="font-mono-hud text-xs text-[#94A3B8]">
            {index + 1} / {slides.length}
          </span>
        </div>

        <h3 className="font-display mt-3 text-xl font-bold text-white sm:text-2xl">
          {current.title}
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
          {current.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-sky-300/20 pt-4">
          {current.externalUrl ? (
            <a
              href={current.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn-assemble inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold text-white"
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (current.categorySlug) onFilterCategory(current.categorySlug);
                else onNavigatePage(current.page ?? "events");
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-sky-300/20 bg-white/5 px-5 text-xs font-semibold text-white hover:border-[#38BDF8]"
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous highlight"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sky-300/20 bg-white/5 text-white hover:border-[#38BDF8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next highlight"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sky-300/20 bg-white/5 text-white hover:border-[#38BDF8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tab Indicators */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2" role="tablist">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === index}
            onClick={() => setIndex(idx)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              idx === index
                ? "bg-[#BE185D] text-white"
                : "border border-sky-300/20 bg-white/5 text-[#94A3B8] hover:text-white"
            }`}
          >
            {idx + 1}. {s.title.split(" ")[0]}
          </button>
        ))}
      </div>
    </div>
  );
}
