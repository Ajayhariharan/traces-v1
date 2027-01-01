import { MissionDayGrid } from "@/components/MissionDayGrid";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ChevronRight,
  FileText,
  Lock,
  LogIn,
  MapPin,
  ShoppingBag,
  Trash2,
  Unlock,
  UsersRound,
  X,
} from "lucide-react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { SOLO_COLLEGE_CAP, type EventItem } from "@/data/events";
import { formatTimeRange, getSortedMissions } from "@/lib/missionSchedule";
import { recordAuditLog } from "@/lib/auditLog";
import { lockTeamRecord, type TeamRecord } from "@/lib/teamDb";
import type { PageRoute } from "@/types/navigation";

export function CartPage({
  onLockSolo,
  participant,
  team,
  isTeamLeader = false,
  onTeamChanged,
  selectedSlugs,
  onOpenRoster,
  onRemoveMission,
  onSelectEvent,
  onNavigatePage,
  onOpenLogin,
}: {
  onLockSolo: () => Promise<boolean>;
  participant: LoggedInParticipant | null;
  team?: TeamRecord | null;
  isTeamLeader?: boolean;
  onTeamChanged?: (team: TeamRecord | null) => void;
  selectedSlugs: string[];
  onOpenRoster: (event: EventItem) => void;
  onRemoveMission: (slug: string) => void;
  onResetMissions: () => void;
  onSelectEvent: (ev: EventItem) => void;
  onNavigatePage: (page: PageRoute) => void;
  onOpenLogin: () => void;
}) {
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<"solo" | "team" | null>(null);
  const [teamLockBusy, setTeamLockBusy] = useState(false);
  const [modeFilter, setModeFilter] = useState<"all" | "solo" | "team">("all");

  useEffect(() => {
    setLockNotice(null);
    setConfirmMode(null);
  }, [participant?.participantId, team?.id]);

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

  const isSoloLocked = Boolean(participant.isLocked);
  const isTeamLocked = Boolean(team?.isLocked);
  const soloMissions = missions.filter((m) => m.mode === "solo");
  const teamMissions = missions.filter((m) => m.mode !== "solo");
  const rosters = team?.eventRosters ?? {};
  const incomplete = teamMissions.find(ev => {
    const count = rosters[ev.slug]?.length ?? 0;
    return count < ev.teamSize.min || count > ev.teamSize.max ||
      !rosters[ev.slug]?.some(id => id.toUpperCase() === team?.leaderId.toUpperCase());
  });
  const canEditAny = !isSoloLocked || (Boolean(team && isTeamLeader) && !isTeamLocked);
  const allRelevantLocked =
    (soloCount === 0 || isSoloLocked) &&
    (!isTeamLeader || !team || teamCount === 0 || isTeamLocked) &&
    (soloCount > 0 || (isTeamLeader && Boolean(team) && teamCount > 0));

  const handleConfirmLockSolo = async () => {
    if (soloCount === 0 || isSoloLocked) return;
    const soloSlugs = soloMissions.map((m) => m.slug);
    if (!(await onLockSolo())) { setConfirmMode(null); setLockNotice("Could not lock your missions."); return; }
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
    setConfirmMode(null);
    setLockNotice(
      `Permanently confirmed & locked ${soloSlugs.length} solo mission(s) for ${participant.fullName}.`
    );
  };

  const handleConfirmLockTeam = async () => {
    if (!team || !isTeamLeader || teamCount === 0 || isTeamLocked || incomplete || teamLockBusy) return;
    setTeamLockBusy(true);
    try {
      const updated = await lockTeamRecord(team, rosters);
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
    } catch {
      setConfirmMode(null);
      setLockNotice("Could not confirm the lineup. Refresh to check your team and try again.");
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
            className="pointer-events-none absolute inset-0 origin-center scale-x-[1.05] scale-y-[1.06] sm:scale-x-[1.09] sm:scale-y-[1.14]"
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
          <div className="relative z-10 flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-12 sm:py-6">
            <div className="flex flex-nowrap items-center gap-2.5 sm:gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#5e4226]/45 bg-[#1b140d]/85 text-[#F1D38D] shadow-md sm:h-11 sm:w-11">
                <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-mono-hud text-[9px] font-extrabold tracking-[0.16em] text-[#0b4f40] uppercase sm:text-[10px] sm:tracking-[0.18em]">
                  Personal Schedule Cart
                </p>
                <p className="font-display text-base font-extrabold whitespace-nowrap text-[#1a120b] sm:text-xl">
                  {missions.length} {missions.length === 1 ? "Mission" : "Missions"} Selected
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#5e4226]/45 bg-[#1a120b]/82 px-2 py-1 font-mono-hud text-[10px] font-bold text-[#BFF0D5] sm:px-3 sm:py-1.5 sm:text-xs">
                Day 1: {day1Count}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#5e4226]/45 bg-[#1a120b]/82 px-2 py-1 font-mono-hud text-[10px] font-bold text-[#F1D38D] sm:px-3 sm:py-1.5 sm:text-xs">
                Day 2: {day2Count}
              </span>
              <span aria-hidden="true" className="h-0 basis-full sm:hidden" />
              {canEditAny ? (
                <button
                  type="button"
                  onClick={() => onNavigatePage("events")}
                  className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#08382e] bg-[#0b4f40] px-2.5 text-[10px] font-bold text-[#f7efe6] shadow-md transition hover:bg-[#0f6b56] sm:h-9 sm:gap-1.5 sm:px-4 sm:text-xs"
                >
                  <span>Add Missions</span>
                  <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>
              ) : null}
              {soloCount > 0 || isSoloLocked ? (
                <button
                  type="button"
                  disabled={isSoloLocked}
                  onClick={() => {
                    if (!isSoloLocked) setConfirmMode("solo");
                  }}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-[10px] font-bold shadow-md transition sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs ${
                    isSoloLocked
                      ? "cursor-default border-[#6EE7B7]/60 bg-[#1a4a3d]/80 text-[#D1FAE5]"
                      : "cursor-pointer border-[#5e4226] bg-[#1b140d] text-[#FFD166] hover:bg-[#2a2015]"
                  }`}
                >
                  {isSoloLocked ? (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Solo Locked</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>Lock Solo ({soloCount})</span>
                    </>
                  )}
                </button>
              ) : null}
              {isTeamLeader && team && (teamCount > 0 || isTeamLocked) ? (
                <button
                  type="button"
                  disabled={isTeamLocked || !!incomplete || teamLockBusy}
                  onClick={() => {
                    if (!isTeamLocked) setConfirmMode("team");
                  }}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-[10px] font-bold shadow-md transition sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs ${
                    isTeamLocked
                      ? "cursor-default border-[#6EE7B7]/60 bg-[#1a4a3d]/80 text-[#D1FAE5]"
                      : "cursor-pointer border-[#5e4226] bg-[#1b140d] text-[#6EE7B7] hover:bg-[#2a2015] disabled:opacity-60"
                  }`}
                >
                  {isTeamLocked ? (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Team Locked</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>Lock Team ({teamCount})</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </section>
        {isTeamLeader && !isTeamLocked && incomplete && (
          <p role="status" className="rounded-lg border border-amber-300/40 bg-black/70 p-3 text-sm text-amber-100">
            Choose participants, including the team leader, on each team card before locking. Still needed for {incomplete.title}.
            {modeFilter === "solo" && <button className="ml-2 underline" onClick={() => setModeFilter("team")}>Show team events</button>}
          </p>
        )}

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
          <MissionDayGrid missions={visibleMissions} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(ev) => {
              const ids = rosters[ev.slug] ?? [];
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
                    {SOLO_COLLEGE_CAP[ev.slug] ? (
                      <p className="mt-1 text-[11px] font-bold text-[#7c5c3e]">
                        Max {SOLO_COLLEGE_CAP[ev.slug]} individual participants per college
                      </p>
                    ) : null}
                    {ev.club ? (
                      <p className="mt-0.5 font-mono-hud text-[11px] font-bold text-[#0b4f40] uppercase">
                        {ev.club} Club
                      </p>
                    ) : null}

                    {team && ev.mode !== "solo" && (
                      <button type="button" aria-haspopup="dialog"
                        aria-label={`${ids.length} participants for ${ev.title}`}
                        disabled={teamLockBusy} onClick={() => onOpenRoster(ev)}
                        className="cart-roster flex w-full items-center gap-2 text-[#efd099] transition-colors hover:text-[#fff2cc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4f40]">
                        <UsersRound size={15} aria-hidden="true" />
                        <span className="font-mono-hud text-[11px] font-bold tracking-[0.1em] uppercase">
                          Participants
                        </span>
                        <span className="cart-roster-rule" aria-hidden="true" />
                        <span className="font-mono-hud text-sm font-bold tabular-nums">{ids.length}</span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    )}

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
            }}
          </MissionDayGrid>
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
                  <span className="font-semibold text-[#F2ECE1]">{ev.title}
                    {confirmMode === "team" && <span className="block font-normal">{team?.members
                      .filter(m => rosters[ev.slug]?.includes(m.participantId))
                      .map(m => m.fullName).join(", ")}</span>}
                  </span>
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
