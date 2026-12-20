import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  LogOut,
  MapPin,
  Phone,
  QrCode,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  User,
  Users,
  X,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";
import {
  formatTimeRange,
  getSortedMissions,
  seedRegisteredMissionSlugs,
} from "@/lib/missionSchedule";

export function Dashboard({
  participant,
  selectedSlugs,
  onToggleMission,
  onResetMissions,
  onSelectEvent,
  onBackHome,
  onSignOut,
  onSwitchToAdmin,
}: {
  participant: LoggedInParticipant;
  selectedSlugs: string[];
  onToggleMission: (ev: EventItem) => { ok: boolean; error?: string };
  onResetMissions: () => void;
  onSelectEvent: (ev: EventItem) => void;
  onBackHome: () => void;
  onSignOut: () => void;
  onSwitchToAdmin?: () => void;
}) {
  const [passQrUrl, setPassQrUrl] = useState<string>("");

  const registeredSlugs = useMemo(
    () => seedRegisteredMissionSlugs(participant.eventTitles),
    [participant.eventTitles]
  );

  useEffect(() => {
    const payload = JSON.stringify({
      id: participant.participantId,
      name: participant.fullName,
      fest: "TRACES27",
      events: selectedSlugs,
    });
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: "Q",
      margin: 2,
      width: 260,
      color: { dark: "#0B1120", light: "#FFFFFF" },
    })
      .then(setPassQrUrl)
      .catch(() => {});
  }, [participant.participantId, participant.fullName, selectedSlugs]);

  const selectedEvents = useMemo(() => getSortedMissions(selectedSlugs), [selectedSlugs]);

  const handleToggleEvent = (ev: EventItem) => {
    onToggleMission(ev);
  };

  const handleResetSelection = () => {
    onResetMissions();
  };

  const day1Count = selectedEvents.filter((e) => e.day === 1).length;
  const day2Count = selectedEvents.filter((e) => e.day === 2).length;

  const teamMembers = useMemo(() => {
    if (participant.teamMembers && participant.teamMembers.length > 0) {
      return participant.teamMembers;
    }
    return [
      {
        participantId: participant.participantId,
        fullName: participant.fullName,
        department: participant.department,
        yearOfStudy: participant.yearOfStudy,
      },
    ];
  }, [participant]);

  const teamDisplayName =
    participant.teamName?.trim() || `${participant.collegeName} Contingent`;

  return (
    <main className="relative min-h-screen w-full px-4 pt-24 pb-20 sm:px-8 lg:px-12">
      <div className="w-full space-y-8">
        {/* Participant & Profile Summary */}
        <section className="profile-celtic-card overflow-hidden">
          <div
            aria-hidden="true"
            style={{
              backgroundImage: "linear-gradient(90deg, #0B4F40 0%, #6EE7B7 45%, #D4B074 100%)",
            }}
            className="h-[3px] w-full"
          />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#6EE7B7]/50 bg-[#6EE7B7]/10 px-2.5 py-1 text-xs font-semibold text-[#BFF0D5]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Signed In
                  </span>
                  <span className="rounded-md border border-[#D4B074]/45 bg-[#0F6B56]/15 px-2.5 py-1 font-mono-hud text-xs font-semibold text-[#D4B074]">
                    {participant.participantId}
                  </span>
                  <span className="rounded-md border border-sky-300/20 bg-white/5 px-2.5 py-1 text-xs font-semibold text-[#CBD5E1] uppercase">
                    {participant.paymentStatus}
                  </span>
                </div>

                <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
                  Welcome, {participant.fullName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-[#D4B074]" />
                    {participant.collegeName}
                  </span>
                  {participant.department || participant.yearOfStudy ? (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-4 w-4 text-[#6EE7B7]" />
                      {[participant.department, participant.yearOfStudy].filter(Boolean).join(" · ")}
                    </span>
                  ) : null}
                  {participant.gender ? (
                    <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
                      {participant.gender}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-[#94A3B8]" />
                    {participant.maskedMobile}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-sky-300/20 bg-white/5 px-4 text-xs font-semibold text-white hover:border-[#6EE7B7]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Browse Missions</span>
                </button>
                {onSwitchToAdmin ? (
                  <button
                    type="button"
                    onClick={onSwitchToAdmin}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-4 text-xs font-semibold text-[#BFF0D5] hover:border-[#6EE7B7] hover:bg-[#0f6b56]/40"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    <span>Admin Login</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4B074]/45 bg-[#D4B074]/10 px-4 text-xs font-semibold text-[#F2ECE1] hover:border-[#D4B074] hover:bg-[#D4B074]/20"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#D4B074]" />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            <dl className="mt-7 grid gap-4 border-t border-sky-300/20 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Selected Events</dt>
                <dd className="font-display mt-1 text-2xl font-bold text-[#BFF0D5]">
                  {selectedEvents.length}
                </dd>
              </div>
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Schedule Split</dt>
                <dd className="font-display mt-1 text-lg font-bold text-white">
                  D1: {day1Count} · D2: {day2Count}
                </dd>
              </div>
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Payment Status</dt>
                <dd className="font-display mt-1 text-xl font-bold text-[#D4B074] uppercase">
                  {participant.paymentStatus}
                </dd>
              </div>
              <div className="rounded-xl border border-sky-300/20 bg-[#071011]/80 p-4">
                <dt className="text-xs font-medium text-[#94A3B8]">Accommodation</dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 font-display text-xl font-bold text-white">
                  <BedDouble className="h-5 w-5 text-[#94A3B8]" />
                  <span>{participant.accommodationRequired || "No"}</span>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Team Details + Digital Pass */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-8 lg:col-span-8">
            {/* Team Details Card */}
            <section className="profile-celtic-card p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/20 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-300/25 bg-[#6EE7B7]/10">
                    <Users className="h-5 w-5 text-[#6EE7B7]" />
                  </span>
                  <div>
                    <p className="font-mono-hud text-[10px] font-semibold tracking-wider text-[#D4B074] uppercase">
                      Team Details
                    </p>
                    <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                      {teamDisplayName}
                    </h2>
                  </div>
                </div>
                <span className="rounded-md border border-sky-300/20 bg-white/5 px-3 py-1 font-mono-hud text-xs font-semibold text-[#BFF0D5]">
                  {teamMembers.length} {teamMembers.length === 1 ? "Member" : "Members"}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {teamMembers.map((member) => {
                  const isYou = member.participantId === participant.participantId;
                  return (
                    <div
                      key={member.participantId}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-4 ${
                        isYou
                          ? "border-[#6EE7B7]/45 bg-[#6EE7B7]/8"
                          : "border-sky-300/20 bg-[#071011]/70"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-display text-sm font-bold text-white">
                            {member.fullName}
                          </p>
                          {isYou ? (
                            <span className="rounded bg-[#6EE7B7]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#BFF0D5] uppercase">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 font-mono-hud text-[11px] text-[#D4B074]">
                          {member.participantId}
                        </p>
                        {member.department || member.yearOfStudy ? (
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            {[member.department, member.yearOfStudy].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Your Mission Cart (Non-overlapping) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-5 w-5 text-[#D4B074]" />
                  <div>
                    <p className="font-mono-hud text-[10px] font-semibold tracking-wider text-[#BFF0D5] uppercase">
                      Clash-Free Mission Cart
                    </p>
                    <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                      Your Selected Missions ({selectedEvents.length})
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {registeredSlugs.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleResetSelection}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#6EE7B7] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset to Registered</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="glow-btn-assemble inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <span>Browse Missions</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selectedEvents.length === 0 ? (
                <div className="profile-celtic-card p-4 text-sm text-[#CBD5E1]">
                  Your Mission Cart is empty. Click <strong>Browse Missions</strong> to choose the
                  missions you plan to attend — overlapping time slots are automatically blocked.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedEvents.map((ev) => (
                    <article
                      key={ev.slug}
                      className="profile-celtic-card flex flex-col justify-between p-2 sm:p-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-md bg-[#6EE7B7]/15 px-2 py-0.5 text-[10px] font-bold text-[#BFF0D5] uppercase">
                            Day {ev.day} · {ev.mode === "solo" ? "Solo" : "Team"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleEvent(ev)}
                            aria-label={`Remove ${ev.title}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 text-[#94A3B8] hover:border-[#D4B074] hover:text-[#D4B074]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <h3 className="font-display mt-2 text-base font-bold text-white">
                          {ev.title}
                        </h3>
                        <div className="mt-1.5 space-y-1 text-xs text-[#CBD5E1]">
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                            <span>{formatTimeRange(ev)}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#D4B074]" />
                            <span>{ev.venue ?? "TCE Campus"}</span>
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-sky-300/15 pt-2.5">
                        <button
                          type="button"
                          onClick={() => onSelectEvent(ev)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6EE7B7] hover:underline"
                        >
                          <span>Details</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        {ev.rulebooks?.[0] ? (
                          <a
                            href={ev.rulebooks[0].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-white"
                          >
                            <FileText className="h-3 w-3" /> Rulebook
                          </a>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar: Digital Pass */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
            <div className="flex items-center gap-2 text-[#6EE7B7]">
              <QrCode className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-white">Your Digital Pass</h2>
            </div>

            <div className="profile-celtic-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-sky-300/20 px-5 py-4">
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
                    <p className="text-[10px] font-semibold text-[#D4B074] uppercase">
                      Official Entry Pass
                    </p>
                  </div>
                </div>
                <ShieldCheck className="h-5 w-5 text-[#BFF0D5]" />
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

                <p className="font-mono-hud mt-4 text-base font-bold text-[#6EE7B7]">
                  {participant.participantId}
                </p>
                <p className="font-display mt-1 text-base font-bold text-white">
                  {participant.fullName}
                </p>
                <p className="mt-0.5 text-xs text-[#94A3B8]">{participant.collegeName}</p>
                <p className="mt-2 font-mono-hud text-[11px] text-[#BFF0D5]">
                  {selectedEvents.length} events selected (no clashes)
                </p>
                <p className="mt-3 rounded-lg border border-sky-300/20 bg-[#071011]/80 px-3.5 py-2 text-[11px] text-[#CBD5E1]">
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
