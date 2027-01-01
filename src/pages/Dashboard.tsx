import { getApiToken } from "@/lib/backendApi";
import { MissionDayGrid } from "@/components/MissionDayGrid";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
  UserPlus,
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
} from "@/lib/missionSchedule";
import {
  addMemberToTeam,
  createTeamWithMembers,
  disbandTeam,
  lookupParticipantById,
  removeMemberFromTeam,
  type TeamRecord,
} from "@/lib/teamDb";

export function Dashboard({
  participant,
  team,
  isTeamLeader,
  onTeamChanged,
  selectedSlugs,
  onToggleMission,
  onResetMissions,
  onSelectEvent,
  onBackHome,
  onSignOut,
}: {
  participant: LoggedInParticipant;
  team: TeamRecord | null;
  isTeamLeader: boolean;
  onTeamChanged: (nextTeam: TeamRecord | null) => void;
  selectedSlugs: string[];
  onToggleMission: (ev: EventItem) => { ok: boolean; error?: string };
  onResetMissions: () => void;
  onSelectEvent: (ev: EventItem) => void;
  onBackHome: () => void;
  onSignOut: () => void;
}) {
  const [passQrUrl, setPassQrUrl] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [busyAction, setBusyAction] = useState<
    null | "create" | "add" | "remove" | "disband"
  >(null);
  const teamBusy = busyAction !== null;
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamNotice, setTeamNotice] = useState<string | null>(null);
  const [addMemberInput, setAddMemberInput] = useState("");
  const [addMemberEmailInput, setAddMemberEmailInput] = useState("");
  const [missionError, setMissionError] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<{
    participantId: string;
    fullName: string;
  } | null>(null);
  const [disbandOpen, setDisbandOpen] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(false);
  const [missionModeFilter, setMissionModeFilter] = useState<"all" | "solo" | "team">("all");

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
  const soloEventsCount = selectedEvents.filter((e) => e.mode === "solo").length;
  const teamEventsCount = selectedEvents.filter((e) => e.mode !== "solo").length;
  const filteredSelectedEvents = useMemo(
    () =>
      missionModeFilter === "all"
        ? selectedEvents
        : missionModeFilter === "solo"
          ? selectedEvents.filter((e) => e.mode === "solo")
          : selectedEvents.filter((e) => e.mode !== "solo"),
    [selectedEvents, missionModeFilter]
  );

  const handleToggleEvent = (ev: EventItem) => {
    const res = onToggleMission(ev);
    setMissionError(res.ok ? null : res.error ?? "Cannot modify this mission.");
  };

  const viewerId = participant.participantId;
  const roster = team?.members.map(member => member.participantId).join(",") ?? "";
  const [contacts, setContacts] = useState<{ viewer: string; emails: Record<string, string> } | null>(null);
  useEffect(() => {
    const token = getApiToken();
    if (!token) return;
    const controller = new AbortController();
    fetch("/api/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-traces-token": token },
      body: JSON.stringify({ action: "profile_emails" }),
      signal: controller.signal,
    }).then(response => response.ok ? response.json() : null).then(data => {
      if (!controller.signal.aborted && data?.emails) setContacts({ viewer: viewerId, emails: data.emails });
    }).catch(() => { /* Contact details are optional. Keep the dashboard usable offline. */ });
    return () => controller.abort();
  }, [viewerId, roster]);
  const emails = contacts?.viewer === viewerId ? contacts.emails : {};

  const day1Count = selectedEvents.filter((e) => e.day === 1).length;
  const day2Count = selectedEvents.filter((e) => e.day === 2).length;

  const teamMembers = useMemo(() => {
    if (team && team.members.length > 0) {
      return team.members;
    }
    if (participant.teamMembers && participant.teamMembers.length > 0) {
      return participant.teamMembers.map((m) => ({
        ...m,
        role: "member" as const,
      }));
    }
    return [
      {
        participantId: participant.participantId,
        fullName: participant.fullName,
        department: participant.department,
        yearOfStudy: participant.yearOfStudy,
        role: "member" as const,
      },
    ];
  }, [team, participant]);

  const teamDisplayName =
    team?.teamName || participant.teamName?.trim() || `${participant.collegeName} Contingent`;

  const handleCreateTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    setBusyAction("create");
    const res = await createTeamWithMembers(participant, newTeamName, []);
    setBusyAction(null);
    if (!res.ok) {
      setTeamError(res.error);
      return;
    }
    onTeamChanged(res.team);
    setCreateOpen(false);
    setNewTeamName("");
    setMembersExpanded(true);
    setTeamNotice(`Team "${res.team.teamName}" created! Add your teammates below.`);
  };

  const handleLeaderAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team || !isTeamLeader) return;
    const pid = addMemberInput.trim().toUpperCase();
    const email = addMemberEmailInput.trim().toLowerCase();
    if (!pid || !email) {
      setTeamError("Enter both the teammate's TRACES ID and registered Gmail ID.");
      return;
    }
    setTeamError(null);
    setTeamNotice(null);
    setBusyAction("add");
    const lookup = await lookupParticipantById(pid, email);
    if (!lookup.ok) {
      setBusyAction(null);
      setTeamError(lookup.error);
      return;
    }
    const res = await addMemberToTeam(team, lookup.participant);
    setBusyAction(null);
    if (!res.ok) {
      setTeamError(res.error);
      return;
    }
    onTeamChanged(res.team);
    setAddMemberInput("");
    setAddMemberEmailInput("");
    setTeamNotice(`Added ${lookup.participant.fullName} (${lookup.participant.participantId}) to your team.`);
  };

  const handleLeaderRemoveMember = async (pid: string, name: string) => {
    if (!team || !isTeamLeader) return;
    setTeamError(null);
    setTeamNotice(null);
    setBusyAction("remove");
    const res = await removeMemberFromTeam(team, pid);
    setBusyAction(null);
    if (!res.ok) {
      setTeamError(res.error);
      return;
    }
    onTeamChanged(res.team);
    setTeamNotice(`Removed ${name} (${pid}) from your team.`);
  };

  const handleDisbandConfirm = async () => {
    if (!team || !isTeamLeader) return;
    setTeamError(null);
    setTeamNotice(null);
    setBusyAction("disband");
    const res = await disbandTeam(team);
    setBusyAction(null);
    setDisbandOpen(false);
    if (!res.ok) {
      setTeamError(res.error);
      return;
    }
    onTeamChanged(null);
    setTeamNotice(`Team "${team.teamName}" has been disbanded.`);
  };

  return (
    <main className="relative min-h-screen w-full px-4 pt-24 pb-24 sm:px-8 lg:px-12">
      <div className="w-full space-y-6">
        {/* Compact Participant Greeting */}
        <section className="profile-celtic-card overflow-hidden">
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-[#D4B074]/45 bg-[#0F6B56]/15 px-2 py-0.5 font-mono-hud text-[11px] font-semibold text-[#D4B074]">
                    {participant.participantId}
                  </span>
                </div>

                <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                  Welcome, {participant.fullName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-[#D4B074]" />
                    {participant.collegeName}
                  </span>
                  {participant.department || participant.yearOfStudy ? (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      {[participant.department, participant.yearOfStudy].filter(Boolean).join(" · ")}
                    </span>
                  ) : null}
                  {participant.gender ? <span>{participant.gender}</span> : null}
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#94A3B8]" />
                    {participant.maskedMobile}
                  </span>
                  <ProfileEmail address={emails[viewerId]} />
                </div>
              </div>

              {!team ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTeamError(null);
                      setCreateOpen(true);
                    }}
                    className="glow-btn-assemble inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Create Team</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {!team && teamError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-900/35 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{teamError}</span>
          </div>
        ) : null}
        {!team && teamNotice ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-3.5 py-2.5 text-xs text-[#BFF0D5]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <span>{teamNotice}</span>
          </div>
        ) : null}

        {/* Team Details (only when a team exists) + Selected Missions */}
        <div className="space-y-6">
          {team ? (
            <section className="profile-celtic-card p-4 sm:p-6">
              <div className={`flex flex-wrap items-center justify-between gap-3 ${membersExpanded ? "border-b border-sky-300/20 pb-4" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-300/25 bg-[#6EE7B7]/10">
                    <Users className="h-5 w-5 text-[#6EE7B7]" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono-hud text-[10px] font-semibold tracking-wider text-[#D4B074] uppercase">
                        Team Details
                      </p>
                      {team ? (
                        isTeamLeader ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[#D4B074]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFD166] uppercase">
                            <Crown className="h-3 w-3" /> Team Leader
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-[#6EE7B7]/15 px-2 py-0.5 text-[10px] font-bold text-[#BFF0D5] uppercase">
                            Team Member
                          </span>
                        )
                      ) : null}
                    </div>
                    <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                      {teamDisplayName}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-8 items-center rounded-md border border-sky-300/20 bg-white/5 px-3 font-mono-hud text-xs font-semibold text-[#BFF0D5]">
                    {teamMembers.length} {teamMembers.length === 1 ? "Member" : "Members"}
                  </span>
                  {team && isTeamLeader ? (
                    <button
                      type="button"
                      disabled={teamBusy}
                      onClick={() => setDisbandOpen(true)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/12 px-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Disband Group</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-expanded={membersExpanded}
                    aria-label={membersExpanded ? "Hide team members" : "Show team members"}
                    title={membersExpanded ? "Hide team members" : "Show team members"}
                    onClick={() => setMembersExpanded((prev) => !prev)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#6EE7B7]/35 bg-[#0f6b56]/20 text-[#6EE7B7] transition hover:border-[#6EE7B7]/65 hover:bg-[#0f6b56]/35"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        membersExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {!team ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTeamError(null);
                        setCreateOpen(true);
                      }}
                      className="glow-btn-assemble inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Create Team</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {teamError ? (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-900/35 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{teamError}</span>
                </div>
              ) : null}
              {teamNotice ? (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-3 py-2 text-xs text-[#BFF0D5]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
                  <span>{teamNotice}</span>
                </div>
              ) : null}

              {membersExpanded ? (
                <>
                  <div className="mt-4 space-y-2">
                    <div className="hidden grid-cols-[minmax(150px,1.25fr)_minmax(90px,0.65fr)_minmax(160px,1.4fr)_minmax(100px,0.8fr)_minmax(56px,0.45fr)_minmax(86px,0.65fr)_36px] items-center gap-3 px-4 pb-1 font-mono-hud text-[10px] font-bold tracking-wider text-[#D4B074]/85 uppercase lg:grid">
                      <span>Name</span>
                      <span>TRACES ID</span>
                      <span>College</span>
                      <span>Department</span>
                      <span>Year</span>
                      <span>Role</span>
                      <span className="sr-only">Action</span>
                    </div>
                    {teamMembers.map((member) => {
                      const isYou = member.participantId === participant.participantId;
                      const isLeaderMember =
                        team?.leaderId.toUpperCase() === member.participantId.toUpperCase() ||
                        member.role === "leader";
                      const memberCollege = team?.collegeName || participant.collegeName || "—";
                      return (
                        <div
                          key={member.participantId}
                          className={`grid grid-cols-1 items-center gap-2 rounded-xl border px-4 py-2.5 lg:grid-cols-[minmax(150px,1.25fr)_minmax(90px,0.65fr)_minmax(160px,1.4fr)_minmax(100px,0.8fr)_minmax(56px,0.45fr)_minmax(86px,0.65fr)_36px] lg:gap-3 ${
                            isYou
                              ? "border-[#6EE7B7]/45 bg-[#6EE7B7]/8"
                              : "border-sky-300/20 bg-[#071011]/70"
                          }`}
                        >
                          <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex min-w-0 items-center gap-2">
                              <p className="truncate font-display text-sm font-bold text-white">
                                {member.fullName}
                              </p>
                              {isYou ? (
                                <span className="shrink-0 rounded bg-[#6EE7B7]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#BFF0D5] uppercase">
                                  You
                                </span>
                              ) : null}
                            </div>
                            <ProfileEmail address={emails[member.participantId]} />
                          </div>

                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-mono-hud text-[10px] text-slate-400 uppercase lg:hidden">
                              ID:
                            </span>
                            <span className="font-mono-hud font-semibold text-[#D4B074]">
                              {member.participantId}
                            </span>
                          </div>

                          <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-200">
                            <span className="font-mono-hud text-[10px] text-slate-400 uppercase lg:hidden">
                              College:
                            </span>
                            <span className="truncate" title={memberCollege}>
                              {memberCollege}
                            </span>
                          </div>

                          <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-200">
                            <span className="font-mono-hud text-[10px] text-slate-400 uppercase lg:hidden">
                              Dept:
                            </span>
                            <span className="truncate">
                              {member.department || "—"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-slate-300">
                            <span className="font-mono-hud text-[10px] text-slate-400 uppercase lg:hidden">
                              Year:
                            </span>
                            <span>{member.yearOfStudy || "—"}</span>
                          </div>

                          <div className="flex items-center">
                            {isLeaderMember ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#D4B074]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFD166] uppercase">
                                <Crown className="h-2.5 w-2.5" /> Leader
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center rounded bg-slate-800/90 px-2 py-0.5 text-[10px] font-semibold text-slate-300 uppercase">
                                Member
                              </span>
                            )}
                          </div>

                          <div className="flex justify-end">
                            {team && isTeamLeader && !isLeaderMember ? (
                              <button
                                type="button"
                                disabled={teamBusy}
                                onClick={() =>
                                  setMemberToRemove({
                                    participantId: member.participantId,
                                    fullName: member.fullName,
                                  })
                                }
                                aria-label={`Remove ${member.fullName}`}
                                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-rose-500/35 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Team Leader: Add Member by TRACES ID + Gmail ID */}
                  {team && isTeamLeader ? (
                    <form
                      onSubmit={handleLeaderAddMember}
                      className="mt-4 flex flex-col gap-2 border-t border-sky-300/15 pt-4 sm:flex-row"
                    >
                      <input
                        type="text"
                        value={addMemberInput}
                        onChange={(e) => setAddMemberInput(e.target.value)}
                        placeholder="Teammate TRACES ID (e.g. TX00000)"
                        className="h-9 flex-1 rounded-lg border border-sky-300/25 bg-[#071011]/85 px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#6EE7B7] focus:outline-none"
                      />
                      <input
                        type="email"
                        value={addMemberEmailInput}
                        onChange={(e) => setAddMemberEmailInput(e.target.value)}
                        placeholder="Teammate's registered email (from Google Form)"
                        className="h-9 flex-1 rounded-lg border border-sky-300/25 bg-[#071011]/85 px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#6EE7B7] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={teamBusy || !addMemberInput.trim() || !addMemberEmailInput.trim()}
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#6EE7B7]/45 bg-[#0b4f40] px-4 text-xs font-semibold text-white transition hover:bg-[#0f6b56] disabled:opacity-50"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{busyAction === "add" ? "Adding..." : "Add Member"}</span>
                      </button>
                    </form>
                  ) : null}

                  {team && !isTeamLeader ? (
                    <p className="mt-3 rounded-lg border border-sky-300/20 bg-[#071011]/75 px-3 py-2 text-xs text-[#CBD5E1]">
                      You are a member of <strong>{team.teamName}</strong>. Only your Team Leader can add or remove team members and select <strong>Team</strong> events.
                    </p>
                  ) : null}
                </>
              ) : null}
            </section>
          ) : null}

            {/* Your Mission Cart (Non-overlapping) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-4 w-4 shrink-0 text-[#D4B074] sm:h-5 sm:w-5" />
                  <div>
                    <h2 className="font-display text-base font-bold whitespace-nowrap text-white sm:text-2xl">
                      Your Selected Missions ({selectedEvents.length})
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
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

              <div className="rounded-xl border border-[#D4B074]/35 bg-[#071011]/80 px-4 py-3 text-xs leading-relaxed text-[#E2E8F0]">
                <strong className="text-[#FFD166]">Event Selection Note:</strong>{" "}
                <strong>Solo Events</strong> can be selected and participated in only by the currently signed-in user.{" "}
                <strong>Team Events</strong> can only be selected or removed by the{" "}
                <strong>Team Leader</strong> (create a team above to become Team Leader).
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: `All (${selectedEvents.length})` },
                    { id: "solo", label: `Solo (${soloEventsCount})` },
                    { id: "team", label: `Team (${teamEventsCount})` },
                  ] as const
                ).map((tabOpt) => (
                  <button
                    key={tabOpt.id}
                    type="button"
                    onClick={() => setMissionModeFilter(tabOpt.id)}
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 font-mono-hud text-xs font-bold uppercase transition ${
                      missionModeFilter === tabOpt.id
                        ? "border-[#6EE7B7] bg-[#0b4f40] text-[#BFF0D5]"
                        : "border-sky-300/20 bg-white/5 text-[#CBD5E1] hover:border-[#D4B074]"
                    }`}
                  >
                    {tabOpt.label}
                  </button>
                ))}
              </div>

              {missionError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-900/35 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{missionError}</span>
                </div>
              ) : null}

              {filteredSelectedEvents.length === 0 ? (
                <div className="profile-celtic-card p-4 text-sm text-[#CBD5E1]">
                  {selectedEvents.length === 0 ? (
                    <>
                      Your Mission Cart is empty. Click <strong>Browse Missions</strong> to choose the
                      missions you plan to attend — overlapping time slots are automatically blocked.
                    </>
                  ) : (
                    <>No {missionModeFilter} events selected yet.</>
                  )}
                </div>
              ) : (
                <MissionDayGrid missions={filteredSelectedEvents} className="grid gap-3 sm:grid-cols-2">
                  {(ev) => (
                    <article
                      key={ev.slug}
                      className="profile-celtic-card flex flex-col justify-between p-2 sm:p-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-md bg-[#6EE7B7]/15 px-2 py-0.5 text-[10px] font-bold text-[#BFF0D5] uppercase">
                            Day {ev.day} · {ev.mode === "solo" ? "Solo" : "Team"}
                          </span>
                          {ev.mode === "solo" || isTeamLeader ? (
                            <button
                              type="button"
                              onClick={() => handleToggleEvent(ev)}
                              aria-label={`Remove ${ev.title}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 text-[#94A3B8] hover:border-[#D4B074] hover:text-[#D4B074]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-[#D4B074]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFD166]">
                              <Lock className="h-2.5 w-2.5" /> Leader
                            </span>
                          )}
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
                  )}
                </MissionDayGrid>
              )}
            </section>
        </div>
      </div>

      {/* Create Team Modal */}
      {createOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-team-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[#D4B074]/50 bg-[#0d1416] p-6 text-[#F2ECE1] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4B074]/45 bg-[#D4B074]/15 text-[#FFD166]">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#6EE7B7] uppercase">
                  Team Builder
                </p>
                <h2 id="create-team-title" className="font-display text-lg font-bold text-white">
                  Create Your Team
                </h2>
              </div>
            </div>

            <form onSubmit={handleCreateTeamSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="new-team-name"
                  className="mb-1 block text-xs font-semibold text-[#E2E8F0]"
                >
                  Team Name
                </label>
                <input
                  id="new-team-name"
                  type="text"
                  required
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Enter your team name"
                  className="h-10 w-full rounded-lg border border-sky-300/25 bg-[#071011] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#6EE7B7] focus:outline-none"
                />
                <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    <strong>Note:</strong> Team name must be unique. Once created, the team name{" "}
                    <strong>cannot be renamed again</strong>.
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-[#6EE7B7]/30 bg-[#6EE7B7]/8 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-[#FFD166]">Team Leader:</span>{" "}
                {participant.fullName} ({participant.participantId})
              </div>

              <div className="rounded-xl border border-sky-300/25 bg-sky-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                <span className="font-semibold text-[#6EE7B7]">Note:</span> Team members can be
                added after creating the team from the{" "}
                <strong className="text-white">Team Details</strong> card in your{" "}
                <strong className="text-white">Profile</strong>.
              </div>

              {teamError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-900/35 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{teamError}</span>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={teamBusy || !newTeamName.trim()}
                  className="glow-btn-assemble inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-5 text-xs font-semibold disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{busyAction === "create" ? "Creating..." : "Confirm & Create Team"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Confirm Remove Member Modal */}
      {memberToRemove ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-member-title"
          className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setMemberToRemove(null)}
        >
          <div
            className="profile-celtic-card relative w-full max-w-md p-5 text-[#F2ECE1]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMemberToRemove(null)}
              aria-label="Close confirmation"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-rose-300 uppercase">
                  Remove Team Member
                </p>
                <h2 id="remove-member-title" className="font-display text-lg font-bold text-white">
                  Confirm Removal
                </h2>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#CBD5E1]">
              Are you sure you want to remove{" "}
              <strong className="text-white">{memberToRemove.fullName}</strong>{" "}
              <span className="font-mono-hud text-[#D4B074]">
                ({memberToRemove.participantId})
              </span>{" "}
              from <strong className="text-white">{teamDisplayName}</strong>? They will no longer see this team or its Team events on their dashboard.
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={teamBusy}
                onClick={async () => {
                  const target = memberToRemove;
                  setMemberToRemove(null);
                  await handleLeaderRemoveMember(target.participantId, target.fullName);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{busyAction === "remove" ? "Removing..." : "Yes, Remove"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Disband Group Modal */}
      {disbandOpen && team ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="disband-team-title"
          className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setDisbandOpen(false)}
        >
          <div
            className="profile-celtic-card relative w-full max-w-md p-5 text-[#F2ECE1]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDisbandOpen(false)}
              aria-label="Close confirmation"
              className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/45 bg-rose-500/15 text-rose-300">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-rose-300 uppercase">
                  Delete Team Group
                </p>
                <h2 id="disband-team-title" className="font-display text-lg font-bold text-white">
                  Disband "{team.teamName}"?
                </h2>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#CBD5E1]">
              Are you sure you want to disband this group? All{" "}
              <strong className="text-white">{team.members.length} member(s)</strong> will be
              removed from the team, and any Team events selected for this group will be cleared. This cannot be undone.
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisbandOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={teamBusy}
                onClick={handleDisbandConfirm}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{busyAction === "disband" ? "Disbanding..." : "Yes, Disband Group"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function ProfileEmail({ address }: { address?: string }) {
  if (!address) return null;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-xs text-slate-300">
      <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#D4B074]" />
      <span className="[overflow-wrap:anywhere]">{address}</span>
    </span>
  );
}
