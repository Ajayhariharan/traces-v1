import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  LogIn,
  MapPin,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import type { EventItem } from "@/data/events";
import {
  getLockedParticipantRecord,
  lockParticipantMissions,
  type LockedParticipantRecord,
} from "@/lib/localDb";
import { formatTimeRange, getSortedMissions } from "@/lib/missionSchedule";
import type { PageRoute } from "@/types/navigation";

export function CartPage({
  participant,
  selectedSlugs,
  onRemoveMission,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  selectedSlugs: string[];
  onRemoveMission: (slug: string) => void;
  onResetMissions: () => void;
  onSelectEvent: (ev: EventItem) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [lockedRecord, setLockedRecord] = useState<LockedParticipantRecord | null>(() =>
    participant ? getLockedParticipantRecord(participant.participantId) : null
  );
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  useEffect(() => {
    setLockedRecord(
      participant ? getLockedParticipantRecord(participant.participantId) : null
    );
    setLockNotice(null);
  }, [participant]);

  if (!participant) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center px-4 pt-24 pb-28">
        <div className="hud-panel w-full max-w-md rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B074]/45 bg-[#0f6b56]/20 text-[#BFF0D5]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <p className="mt-4 font-mono-hud text-[11px] font-bold tracking-[0.2em] text-[#D4B074] uppercase">
            Mission Cart
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#CFD9D2]">
            Sign in with your Participant ID to view and manage your clash-free selected missions.
          </p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="glow-btn-assemble mt-6 inline-flex h-11 items-center gap-2 rounded-lg px-6 text-xs font-semibold uppercase"
          >
            <LogIn className="h-4 w-4" />
            <span>Participant Login</span>
          </button>
        </div>
      </main>
    );
  }

  const missions = getSortedMissions(selectedSlugs);
  const day1Count = missions.filter((m) => m.day === 1).length;
  const day2Count = missions.filter((m) => m.day === 2).length;

  const isSyncedWithLock =
    Boolean(lockedRecord) &&
    lockedRecord!.lockedSlugs.length === selectedSlugs.length &&
    selectedSlugs.every((s) => lockedRecord!.lockedSlugs.includes(s));

  const handleConfirmLock = () => {
    if (selectedSlugs.length === 0) return;
    const saved = lockParticipantMissions(participant, selectedSlugs);
    setLockedRecord(saved);
    setLockNotice(
      `Confirmed & locked ${saved.lockedSlugs.length} mission(s) for ${saved.collegeName} (${saved.teamName}). Visible in Admin Portal!`
    );
  };

  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Gold-leaf Norse Stone Tablet Summary Banner */}
        <section className="relative overflow-hidden drop-shadow-[0_18px_36px_rgba(0,0,0,0.82)]">
          <img
            src="/brand/cart-tablet.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#f6ecd7]/25"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-9 sm:py-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#5e4226]/45 bg-[#1b140d]/85 text-[#F1D38D] shadow-md">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-[0.18em] text-[#0b4f40] uppercase">
                  Clash-Free Personal Schedule
                </p>
                <p className="font-display text-lg font-extrabold text-[#1a120b] sm:text-xl">
                  {missions.length} {missions.length === 1 ? "Mission" : "Missions"} Selected
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-[#5e4226]/45 bg-[#1a120b]/82 px-3 py-1.5 font-mono-hud text-xs font-bold text-[#BFF0D5]">
                Day 1: {day1Count}
              </span>
              <span className="rounded-lg border border-[#5e4226]/45 bg-[#1a120b]/82 px-3 py-1.5 font-mono-hud text-xs font-bold text-[#F1D38D]">
                Day 2: {day2Count}
              </span>
              <button
                type="button"
                onClick={() => onNavigatePage("events")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#08382e] bg-[#0b4f40] px-4 text-xs font-bold text-[#f7efe6] shadow-md transition hover:bg-[#0f6b56]"
              >
                <span>Add Missions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {missions.length > 0 ? (
                <button
                  type="button"
                  onClick={handleConfirmLock}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-4 text-xs font-bold shadow-md transition ${
                    isSyncedWithLock
                      ? "border-[#0b4f40] bg-[#16382f] text-[#A7F3D0]"
                      : "border-[#5e4226] bg-[#1b140d] text-[#FFD166] hover:bg-[#2a2015]"
                  }`}
                >
                  {isSyncedWithLock ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Confirmed &amp; Locked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>{lockedRecord ? "Update Lock" : "Confirm & Lock Missions"}</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {lockNotice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-4 py-3 text-xs font-semibold text-[#BFF0D5]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <span>{lockNotice}</span>
          </div>
        ) : null}

        {/* Selected Missions Grid */}
        {missions.length === 0 ? (
          <div className="hud-panel rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-[#F2ECE1]">
              Your Mission Cart is Empty
            </p>
            <p className="mt-2 text-sm text-[#8FA39A]">
              Explore the Missions tab to pick the events you plan to attend — time overlaps are
              automatically blocked.
            </p>
            <button
              type="button"
              onClick={() => onNavigatePage("events")}
              className="glow-btn-assemble mt-5 inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold uppercase"
            >
              <span>Browse Missions</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {missions.map((ev) => (
              <article
                key={ev.slug}
                className="group relative flex min-h-[218px] flex-col justify-between drop-shadow-[0_18px_32px_rgba(0,0,0,0.82)] transition-transform duration-200 hover:-translate-y-1"
              >
                <img
                  src="/brand/cart-tablet.png"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[6px] bg-[#f7edd9]/28"
                />

                <div className="relative z-10 flex h-full flex-col justify-between px-7 py-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded border border-[#5e4226]/45 bg-[#1b140d]/82 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold text-[#F1D38D] uppercase">
                        Day {ev.day} · {ev.mode === "solo" ? "Solo" : "Team"}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveMission(ev.slug)}
                        aria-label={`Remove ${ev.title}`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#5e4226]/45 bg-[#f7efe2]/75 text-[#4a3525] transition hover:border-[#8b2635] hover:bg-[#8b2635] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <h2 className="font-display mt-3 text-lg font-extrabold text-[#16100c]">
                      {ev.title}
                    </h2>
                    {ev.club ? (
                      <p className="mt-0.5 font-mono-hud text-[11px] font-bold text-[#0b4f40] uppercase">
                        {ev.club} Club
                      </p>
                    ) : null}

                    <div className="mt-3 space-y-1.5 text-xs font-semibold text-[#2e231c]">
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#0b4f40]" />
                        <span>{formatTimeRange(ev)}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5e3e1e]" />
                        <span>{ev.venue ?? "TCE Campus"}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#5e4226]/35 pt-3">
                    <button
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-[#0b4f40] hover:underline"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {ev.rulebooks?.[0] ? (
                      <a
                        href={ev.rulebooks[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2e231c] hover:text-[#0b4f40]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Rulebook</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Footer Action to View Pass */}
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => onNavigatePage("dashboard")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4B074]/45 bg-[#071011]/85 px-6 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
          >
            <span>View My Pass &amp; Team Details</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#D4B074]" />
          </button>
        </div>
      </div>
    </main>
  );
}
