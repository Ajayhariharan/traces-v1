import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { eventsData, type EventItem } from "@/data/events";

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0b80-\u0bff]+/g, "");
}

export function Dashboard({
  participant,
  onSelectEvent,
  onBackHome,
}: {
  participant: LoggedInParticipant;
  onSelectEvent: (ev: EventItem) => void;
  onBackHome: () => void;
}) {
  const [passQrUrl, setPassQrUrl] = useState<string>("");

  useEffect(() => {
    const payload = JSON.stringify({
      id: participant.participantId,
      name: participant.fullName,
      fest: "TRACES27",
    });
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: "Q",
      margin: 2,
      width: 260,
      color: { dark: "#0B1120", light: "#FFFFFF" },
    })
      .then(setPassQrUrl)
      .catch(() => {});
  }, [participant.participantId, participant.fullName]);

  const mappedEvents = useMemo(() => {
    const byNorm = new Map<string, EventItem>();
    for (const ev of eventsData) {
      byNorm.set(normalizeKey(ev.title), ev);
      byNorm.set(normalizeKey(ev.slug), ev);
    }
    return participant.eventTitles.map((title) => ({
      rawTitle: title,
      catalogEvent: byNorm.get(normalizeKey(title)) ?? null,
    }));
  }, [participant.eventTitles]);

  const matchedCount = mappedEvents.filter((m) => Boolean(m.catalogEvent)).length;

  return (
    <main className="relative min-h-screen w-full px-4 pt-24 pb-24 sm:px-8 sm:pt-32 lg:px-12">
      <div className="w-full space-y-8">
        <section className="hud-panel overflow-hidden rounded-2xl">
          <div className="h-[3px] w-full bg-[#9E1B32]" />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#2DD4BF]/45 bg-[#2DD4BF]/10 px-2.5 py-1 text-xs font-semibold text-[#2DD4BF]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Signed In
                  </span>
                  <span className="rounded-md border border-[#C99A3E]/45 bg-[#C99A3E]/10 px-2.5 py-1 font-mono-hud text-xs font-semibold text-[#C99A3E]">
                    {participant.participantId}
                  </span>
                  <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#CBD5E1] uppercase">
                    {participant.paymentStatus}
                  </span>
                </div>

                <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
                  Welcome, {participant.fullName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-[#C99A3E]" />
                    {participant.collegeName}
                  </span>
                  {participant.department || participant.yearOfStudy ? (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-4 w-4 text-[#60A5FA]" />
                      {[participant.department, participant.yearOfStudy].filter(Boolean).join(" · ")}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-[#94A3B8]" />
                    {participant.maskedMobile}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#C99A3E]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Fest</span>
              </button>
            </div>

            <dl className="mt-7 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Registered Events</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-white">
                  {mappedEvents.length}
                </dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Linked Rulebooks</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#60A5FA]">
                  {matchedCount}
                </dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Payment Status</dt>
                <dd className="font-display mt-1 text-xl font-bold text-[#C99A3E] uppercase">
                  {participant.paymentStatus}
                </dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080B12]/70 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Accommodation</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-display text-xl font-bold text-white">
                  <BedDouble className="h-5 w-5 text-[#94A3B8]" />
                  <span>{participant.accommodationRequired || "No"}</span>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <section className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                Your Registered Events ({mappedEvents.length})
              </h2>
              <button
                type="button"
                onClick={onBackHome}
                className="text-xs font-semibold text-[#C99A3E] hover:underline"
              >
                Browse All 22 Events →
              </button>
            </div>

            {mappedEvents.length === 0 ? (
              <div className="hud-panel rounded-xl p-6 text-sm text-[#CBD5E1]">
                No competitions found on your Google Sheet record yet. Contact the helpline if an
                event is missing.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {mappedEvents.map(({ rawTitle, catalogEvent }) => {
                  const cat = catalogEvent
                    ? siteConfig.categories.find((c) => c.slug === catalogEvent.categorySlug)
                    : null;
                  return (
                    <article
                      key={rawTitle}
                      className="hud-panel flex flex-col justify-between rounded-xl p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[#C99A3E]">
                            {cat?.shortName ?? "Form Entry"}
                          </span>
                          <span className="text-[11px] font-semibold text-[#2DD4BF]">
                            Registered
                          </span>
                        </div>
                        <h3 className="font-display mt-3 text-base font-bold text-white">
                          {catalogEvent?.title ?? rawTitle}
                        </h3>
                        <div className="mt-2 space-y-1 text-xs text-[#CBD5E1]">
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" />
                            <span>
                              {catalogEvent
                                ? `Day ${catalogEvent.day} · ${catalogEvent.timeDisplay ?? "Time TBA"}`
                                : "23 & 24 Jan 2027 · Schedule TBA"}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#C99A3E]" />
                            <span>{catalogEvent?.venue ?? "TCE Campus"}</span>
                          </p>
                        </div>
                      </div>

                      {catalogEvent ? (
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                          <button
                            type="button"
                            onClick={() => onSelectEvent(catalogEvent)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#60A5FA] hover:underline"
                          >
                            <span>View Details</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                          {catalogEvent.rulebooks?.[0] ? (
                            <a
                              href={catalogEvent.rulebooks[0].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#C99A3E]"
                            >
                              <FileText className="h-3 w-3" /> Rulebook
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2 text-[#C99A3E]">
              <QrCode className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-white">Your Digital Pass</h2>
            </div>

            <div className="hud-panel overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white p-1">
                    <img
                      src={siteConfig.logos.tce}
                      alt={siteConfig.college}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div className="leading-tight">
                    <p className="font-display text-sm font-bold text-white">{BRAND.name}</p>
                    <p className="text-[10px] font-semibold text-[#C99A3E] uppercase">
                      Official Entry Pass
                    </p>
                  </div>
                </div>
                <ShieldCheck className="h-5 w-5 text-[#2DD4BF]" />
              </div>

              <div className="flex flex-col items-center p-6 text-center">
                <div className="rounded-xl bg-white p-3">
                  {passQrUrl ? (
                    <img
                      src={passQrUrl}
                      alt={`QR pass for ${participant.participantId}`}
                      className="h-44 w-44 object-contain"
                    />
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center font-mono-hud text-xs text-[#0B1120]">
                      QR PASS
                    </div>
                  )}
                </div>

                <p className="font-mono-hud mt-4 text-base font-bold text-[#C99A3E]">
                  {participant.participantId}
                </p>
                <p className="font-display mt-1 text-base font-bold text-white">
                  {participant.fullName}
                </p>
                <p className="mt-0.5 text-xs text-[#94A3B8]">{participant.collegeName}</p>
                <p className="mt-4 rounded-lg border border-white/10 bg-[#080B12]/70 px-3.5 py-2 text-[11px] text-[#CBD5E1]">
                  Carry your valid College ID card along with this view-only pass at{" "}
                  {siteConfig.venue}.
                </p>
              </div>
            </div>

            <a
              href={siteConfig.urls.registration}
              target="_blank"
              rel="noopener noreferrer"
              className="glow-btn-assemble flex h-11 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white"
            >
              <span>Open Registration Form</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </aside>
        </div>
      </div>
    </main>
  );
}
