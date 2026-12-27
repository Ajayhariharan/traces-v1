import { useEffect, useState } from "react";
import {
  AlertTriangle,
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
  X,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import type { EventItem } from "@/data/events";
import {
  getLockedParticipantRecord,
  lockParticipantMissions,
  syncParticipantsFromSupabase,
  type LockedParticipantRecord,
} from "@/lib/localDb";
import { formatTimeRange, getSortedMissions } from "@/lib/missionSchedule";
import { recordAuditLog } from "@/lib/auditLog";
import { lockTeamRecord, type TeamRecord } from "@/lib/teamDb";
import type { PageRoute } from "@/types/navigation";

export function CartPage({
  participant,
  team,
  isTeamLeader = false,
  onTeamChanged,
  selectedSlugs,
  onRemoveMission,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  participant: LoggedInParticipant | null;
  team?: TeamRecord | null;
  isTeamLeader?: boolean;
  onTeamChanged?: (team: TeamRecord | null) => void;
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
  const [confirmMode, setConfirmMode] = useState<"solo" | "team" | null>(null);
  const [teamLockBusy, setTeamLockBusy] = useState(false);
  const [modeFilter, setModeFilter] = useState<"all" | "solo" | "team">("all");

  useEffect(() => {
    setLockedRecord(
      participant ? getLockedParticipantRecord(participant.participantId) : null
    );
    setLockNotice(null);
    setConfirmMode(null);
    if (!participant) return;
    let active = true;
    void syncParticipantsFromSupabase().then(() => {
      if (active) {
        setLockedRecord(getLockedParticipantRecord(participant.participantId));
      }
    });
    return () => {
      active = false;
    };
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
  const soloCount = missions.filter((m) => m.mode === "solo").length;
  const teamCount = missions.filter((m) => m.mode !== "solo").length;
  const visibleMissions =
    modeFilter === "all"
      ? missions
      : modeFilter === "solo"
        ? missions.filter((m) => m.mode === "solo")
        : missions.filter((m) => m.mode !== "solo");
  const day1Count = missions.filter((m) => m.day === 1).length;
  const day2Count = missions.filter((m) => m.day === 2).length;

  const isSoloLocked = Boolean(lockedRecord);
  const isTeamLocked = Boolean(team?.isLocked);
  const soloMissions = missions.filter((m) => m.mode === "solo");
  const teamMissions = missions.filter((m) => m.mode !== "solo");
  const canEditAny = !isSoloLocked || (Boolean(team && isTeamLeader) && !isTeamLocked);
  const allRelevantLocked =
    (soloCount === 0 || isSoloLocked) &&
    (!isTeamLeader || !team || teamCount === 0 || isTeamLocked) &&
    (soloCount > 0 || (isTeamLeader && Boolean(team) && teamCount > 0));

  const handleConfirmLockSolo = () => {
    if (soloCount === 0 || isSoloLocked) return;
    const participantWithTeam: LoggedInParticipant = team
      ? {
          ...participant,
          teamName: team.teamName,
          teamMembers: team.members.map((m) => ({
            participantId: m.participantId,
            fullName: m.fullName,
            department: m.department,
            yearOfStudy: m.yearOfStudy,
          })),
        }
      : participant;
    const soloSlugs = soloMissions.map((m) => m.slug);
    const saved = lockParticipantMissions(participantWithTeam, selectedSlugs);
    void recordAuditLog({
      actorName: `${participant.fullName} (${participant.participantId})`,
      actorRole: isTeamLeader ? "Team Leader" : "Participant",
      action: "CART_LOCKED",
      category: "participant",
      targetLabel: `${participant.fullName} (${participant.participantId})`,
      details: `Confirmed & locked ${soloSlugs.length} solo mission(s): ${soloSlugs.join(", ")}`,
      metadata: {
        participantId: participant.participantId,
        teamId: team?.id ?? null,
        teamName: team?.teamName ?? null,
        selectedSlugs: soloSlugs,
      },
    });
    setLockedRecord(saved);
    setConfirmMode(null);
    setLockNotice(
      `Permanently confirmed & locked ${soloSlugs.length} solo mission(s) for ${saved.fullName}.`
    );
  };

  const handleConfirmLockTeam = async () => {
    if (!team || !isTeamLeader || teamCount === 0 || isTeamLocked || teamLockBusy) return;
    setTeamLockBusy(true);
    try {
      const updated = await lockTeamRecord(team);
      onTeamChanged?.(updated);
      const teamSlugs = teamMissions.map((m) => m.slug);
      void recordAuditLog({
        actorName: `${participant.fullName} (${participant.participantId})`,
        actorRole: "Team Leader",
        action: "CART_LOCKED",
        category: "team",
        targetLabel: `Team ${team.teamName} (${team.id})`,
        details: `Confirmed & locked ${teamSlugs.length} team mission(s): ${teamSlugs.join(", ")}`,
        metadata: {
          participantId: participant.participantId,
          teamId: team.id,
          teamName: team.teamName,
          selectedSlugs: teamSlugs,
        },
      });
      setConfirmMode(null);
      setLockNotice(
        `Permanently confirmed & locked ${teamSlugs.length} team mission(s) for team "${team.teamName}".`
      );
    } finally {
      setTeamLockBusy(false);
    }
  };

  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Gold-leaf Norse Stone Tablet Summary Banner */}
        <section className="relative drop-shadow-[0_18px_36px_rgba(0,0,0,0.82)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-center scale-x-[1.09] scale-y-[1.14]"
          >
            <img
              src="/brand/cart-tablet.png"
              alt=""
              draggable={false}
              className="h-full w-full select-none object-fill"
            />
            <div
              className="absolute inset-0 bg-[#f6ecd7]/25"
              style={{
                WebkitMaskImage: 'url("/brand/cart-tablet.png")',
                maskImage: 'url("/brand/cart-tablet.png")',
                WebkitMaskSize: "100% 100%",
                maskSize: "100% 100%",
              }}
            />
          </div>
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 py-5 sm:px-12 sm:py-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#5e4226]/45 bg-[#1b140d]/85 text-[#F1D38D] shadow-md">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-[0.18em] text-[#0b4f40] uppercase">
                  Personal Schedule Cart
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
              {canEditAny ? (
                <button
                  type="button"
                  onClick={() => onNavigatePage("events")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#08382e] bg-[#0b4f40] px-4 text-xs font-bold text-[#f7efe6] shadow-md transition hover:bg-[#0f6b56]"
                >
                  <span>Add Missions</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : null}
              {soloCount > 0 || isSoloLocked ? (
                <button
                  type="button"
                  disabled={isSoloLocked}
                  onClick={() => {
                    if (!isSoloLocked) setConfirmMode("solo");
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold shadow-md transition ${
                    isSoloLocked
                      ? "cursor-not-allowed border-[#0b4f40] bg-[#16382f] text-[#A7F3D0]"
                      : "cursor-pointer border-[#5e4226] bg-[#1b140d] text-[#FFD166] hover:bg-[#2a2015]"
                  }`}
                >
                  {isSoloLocked ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Solo Locked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>Lock Solo ({soloCount})</span>
                    </>
                  )}
                </button>
              ) : null}
              {isTeamLeader && team && (teamCount > 0 || isTeamLocked) ? (
                <button
                  type="button"
                  disabled={isTeamLocked}
                  onClick={() => {
                    if (!isTeamLocked) setConfirmMode("team");
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold shadow-md transition ${
                    isTeamLocked
                      ? "cursor-not-allowed border-[#0b4f40] bg-[#16382f] text-[#A7F3D0]"
                      : "cursor-pointer border-[#5e4226] bg-[#1b140d] text-[#6EE7B7] hover:bg-[#2a2015]"
                  }`}
                >
                  {isTeamLocked ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Team Locked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Lock Team ({teamCount})</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {allRelevantLocked ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-4 py-3 text-xs font-semibold text-[#BFF0D5]"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <span>
              {lockNotice ??
                "Permanently Confirmed & Locked: Your missions are final. This cannot be undone and no further missions can be added or removed."}
            </span>
          </div>
        ) : (isSoloLocked || isTeamLocked) ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-4 py-3 text-xs font-semibold text-[#BFF0D5]"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <span>
              {lockNotice ??
                (isSoloLocked
                  ? "Solo missions are confirmed & locked. You can still edit and lock Team missions separately."
                  : "Team missions are confirmed & locked. You can still edit and lock Solo missions separately.")}
            </span>
          </div>
        ) : missions.length > 0 ? (
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/12 px-4 py-3 text-xs font-semibold text-[#FDE68A]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
            <span>
              <strong>Important Note:</strong> Solo and Team missions can be locked separately. Once locked,
              selected missions <strong>cannot be undone</strong>, added, or removed.{" "}
              <span className="text-[#FFD166]">
                (Solo events are personal; Team events are selected &amp; locked only by your Team Leader.)
              </span>
            </span>
          </div>
        ) : null}

        {/* Solo / Team Toggle Filter */}
        {missions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All (${missions.length})` },
                { id: "solo", label: `Solo (${soloCount})` },
                { id: "team", label: `Team (${teamCount})` },
              ] as const
            ).map((tabOpt) => (
              <button
                key={tabOpt.id}
                type="button"
                onClick={() => setModeFilter(tabOpt.id)}
                data-guide={tabOpt.id === "team" ? "team-cart" : undefined}
                className={`cursor-pointer rounded-lg border px-4 py-1.5 font-mono-hud text-xs font-bold uppercase transition ${
                  modeFilter === tabOpt.id
                    ? "border-[#6EE7B7] bg-[#0b4f40] text-[#BFF0D5]"
                    : "border-[#D4B074]/35 bg-[#071011]/80 text-[#F2ECE1] hover:border-[#D4B074]"
                }`}
              >
                {tabOpt.label}
              </button>
            ))}
          </div>
        ) : null}

        {/* Selected Missions Grid */}
        {visibleMissions.length === 0 ? (
          <div className="hud-panel rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-[#F2ECE1]">
              {missions.length === 0
                ? "Your Mission Cart is Empty"
                : `No ${modeFilter} Missions Selected`}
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
            {visibleMissions.map((ev) => {
              const cardLocked = ev.mode === "solo" ? isSoloLocked : isTeamLocked;
              return (
              <article
                key={ev.slug}
                className="group relative flex min-h-[218px] flex-col justify-between drop-shadow-[0_18px_32px_rgba(0,0,0,0.82)] transition-transform duration-200 hover:-translate-y-1"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 origin-center scale-x-[1.09] scale-y-[1.12]"
                >
                  <img
                    src="/brand/cart-tablet.png"
                    alt=""
                    draggable={false}
                    className="h-full w-full select-none object-fill"
                  />
                  <div
                    className="absolute inset-0 bg-[#f7edd9]/28"
                    style={{
                      WebkitMaskImage: 'url("/brand/cart-tablet.png")',
                      maskImage: 'url("/brand/cart-tablet.png")',
                      WebkitMaskSize: "100% 100%",
                      maskSize: "100% 100%",
                    }}
                  />
                </div>

                <div className="relative z-10 flex h-full flex-col justify-between px-8 py-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded border border-[#5e4226]/45 bg-[#1b140d]/82 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold text-[#F1D38D] uppercase">
                        Day {ev.day} · {ev.mode === "solo" ? "Solo" : "Team"}
                      </span>
                      {!cardLocked && (ev.mode === "solo" || isTeamLeader) ? (
                        <button
                          type="button"
                          onClick={() => onRemoveMission(ev.slug)}
                          aria-label={`Remove ${ev.title}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#5e4226]/45 bg-[#f7efe2]/75 text-[#4a3525] transition hover:border-[#8b2635] hover:bg-[#8b2635] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : cardLocked ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#0b4f40]/45 bg-[#0f6b56]/20 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#0b4f40] uppercase">
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-[#5e4226]/45 bg-[#1b140d]/80 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#FFD166] uppercase">
                          <Lock className="h-3 w-3" />
                          <span>Leader</span>
                        </span>
                      )}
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
              );
            })}
          </div>
        )}

        {/* Footer Action to View Pass */}
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => onNavigatePage("dashboard")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4B074]/45 bg-[#071011]/85 px-6 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
          >
            <span>View My Profile</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#D4B074]" />
          </button>
        </div>
      </div>

      {confirmMode ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-lock-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="profile-celtic-card relative w-full max-w-md p-5 text-[#F2ECE1]">
            <button
              type="button"
              onClick={() => setConfirmMode(null)}
              aria-label="Close confirmation dialog"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#B4A999] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FBBF24]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                  Final Confirmation
                </p>
                <h2 id="confirm-lock-title" className="font-display text-lg font-bold text-white">
                  {confirmMode === "solo"
                    ? "Confirm & Lock Solo Missions?"
                    : "Confirm & Lock Team Missions?"}
                </h2>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs leading-relaxed text-[#FDE68A]">
              <p className="font-bold text-[#FBBF24]">Warning — This action is final:</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Your confirmed {confirmMode === "solo" ? "Solo" : "Team"} missions{" "}
                  <strong>cannot be undone</strong> or removed.
                </li>
                <li>
                  <strong>No further {confirmMode === "solo" ? "Solo" : "Team"} missions can be added</strong>{" "}
                  after locking.
                </li>
              </ul>
            </div>

            <div className="mt-4 max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-3">
              {(confirmMode === "solo" ? soloMissions : teamMissions).map((ev) => (
                <div key={ev.slug} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-[#F2ECE1]">{ev.title}</span>
                  <span className="shrink-0 font-mono-hud text-[10px] text-[#D4B074] uppercase">
                    Day {ev.day}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-[#E2D9CB] transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={teamLockBusy}
                onClick={confirmMode === "solo" ? handleConfirmLockSolo : () => void handleConfirmLockTeam()}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4B074] bg-[#0b4f40] px-4 text-xs font-bold text-white shadow-md transition hover:bg-[#0f6b56] disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5 text-[#FFD166]" />
                <span>
                  {teamLockBusy
                    ? "Locking..."
                    : confirmMode === "solo"
                      ? "Yes, Lock Solo"
                      : "Yes, Lock Team"}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
