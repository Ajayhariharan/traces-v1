import { useCallback, useEffect, useRef, useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { CustomCursor } from "@/components/CustomCursor";
import { TouchRipple } from "@/components/TouchRipple";
import { useAdaptiveQuality } from "@/lib/adaptiveQuality";
import { EventModal } from "@/components/EventModal";
import { type SharedPointer } from "@/components/LightingCursor";
import { OdinforceIntro } from "@/components/OdinforceIntro";
import { HelplineButton } from "@/components/HelplineButton";
import { LoginModal, type LoggedInParticipant } from "@/components/LoginModal";
import { Navbar } from "@/components/Navbar";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { Sidebar } from "@/components/Sidebar";
import { BifrostEnvironment } from "@/components/visual/BifrostEnvironment";
import { visualConfig } from "@/config/visual";
import type { EventItem } from "@/data/events";
import { getLockedParticipantRecord } from "@/lib/localDb";
import {
  findClashingMission,
  formatTimeRange,
  getMissionStorageKey,
  readStoredMissionSlugs,
  seedRegisteredMissionSlugs,
} from "@/lib/missionSchedule";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";
import {
  fetchTeamForParticipant,
  isSoloEventSlug,
  isTeamEventSlug,
  mergeSoloAndTeamSlugs,
  TEAM_UPDATED_EVENT,
  type TeamRecord,
  updateTeamSelectedEvents,
} from "@/lib/teamDb";
import {
  type AdminSession,
  logoutBackendSession,
  readAdminSession,
  writeAdminSession,
} from "@/lib/scoresStore";
import { AdminPage } from "@/pages/AdminPage";
import { CartPage } from "@/pages/CartPage";
import { Dashboard } from "@/pages/Dashboard";
import { ResultsPage, type ResultsGajaData } from "@/pages/ResultsPage";
import { GajaPet } from "@/components/team/GajaPet";
import { GajaTour, useGajaTour } from "@/components/team/GajaTour";
import { SpecialAppearancePage } from "@/pages/SpecialAppearancePage";
import { SponsorsPage } from "@/pages/SponsorsPage";
import { TeamPage } from "@/pages/TeamPage";
import { Home } from "@/pages/Home";
import {
  AboutPage,
  ClubsPage,
  ContactPage,
  EventsPage,
  RegisterPage,
  SchedulePage,
  TeamStayPage,
  VenuesPage,
} from "@/pages/SectionPages";
import {
  pathToRoute,
  ROUTE_TO_PATH,
  type EventFilterPreset,
  type PageRoute,
} from "@/types/navigation";

const SESSION_KEY = "traces_assemble_participant_v1";

const PAGE_TITLES: Partial<Record<PageRoute, string>> = {
  events: "Missions",
  clubs: "Nine Realms of Shrishti",
  schedule: "2-Day Schedule",
  venues: "2-Day Schedule",
  team: "Meet Our Team",
  about: "About & Highlights",
  contact: "Stay, FAQs & Contact",
  cart: "Mission Cart",
  results: "Results",
  sponsors: "Sponsors",
  special: "Special Appearance",
  register: "Registration",
  dashboard: "Profile",
  admin: "Admin Portal",
};

function readStoredParticipant(): LoggedInParticipant | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LoggedInParticipant;
    return parsed?.participantId ? parsed : null;
  } catch {
    return null;
  }
}

function shouldPlayInitialIntro(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  return pathToRoute(window.location.pathname) === "home";
}

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => shouldPlayInitialIntro());
  useAdaptiveQuality();
  const [introExiting, setIntroExiting] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [loginMode, setLoginMode] = useState<"participant" | "admin">("participant");
  const [resultsGajaData, setResultsGajaData] = useState<ResultsGajaData>({
    leaderboard: [],
    results: [],
    demo: false,
  });
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => readAdminSession());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [eventPreset, setEventPreset] = useState<EventFilterPreset>({});
  const [participant, setParticipant] = useState<LoggedInParticipant | null>(() =>
    readStoredParticipant()
  );
  const [team, setTeam] = useState<TeamRecord | null>(null);
  const [personalMissionSlugs, setPersonalMissionSlugs] = useState<string[]>(() => {
    const p = readStoredParticipant();
    return p ? readStoredMissionSlugs(p.participantId, p.eventTitles) : [];
  });
  const [page, setPage] = useState<PageRoute>(() => {
    return pathToRoute(window.location.pathname);
  });

  const pointerRef = useRef<SharedPointer>({ x: -200, y: -200, active: false });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") {
        pointerRef.current.active = false;
        return;
      }
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const handleIntroExitStart = useCallback(() => {
    setIntroExiting(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    document.documentElement.removeAttribute("data-intro-active");
    setIntroExiting(false);
    setShowIntro(false);
  }, []);

  useEffect(() => {
    if (!showIntro) {
      document.documentElement.removeAttribute("data-intro-active");
    }
  }, [showIntro]);

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    if (visualConfig.livingBifrost) {
      document.documentElement.dataset.bifrostActive = "true";
    } else {
      delete document.documentElement.dataset.bifrostActive;
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = pathToRoute(window.location.pathname);
      if (next !== "home") {
        setShowIntro(false);
        document.documentElement.removeAttribute("data-intro-active");
      }
      setPage(next);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback(
    (nextPage: PageRoute) => {
      if (nextPage === page) return;
      if (nextPage !== "home") {
        setShowIntro(false);
        document.documentElement.removeAttribute("data-intro-active");
      }
      setPage(nextPage);
      const targetPath = ROUTE_TO_PATH[nextPage];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, "", targetPath);
      }
      window.scrollTo({ top: 0 });
    },
    [page]
  );

  const openEventsWithFilter = useCallback(
    (preset: EventFilterPreset) => {
      setEventPreset(preset);
      navigateTo("events");
    },
    [navigateTo]
  );

  const clearEventPreset = useCallback(() => {
    setEventPreset({});
  }, []);

  const isTeamLeader = Boolean(
    participant &&
      team &&
      team.leaderId.trim().toUpperCase() === participant.participantId.trim().toUpperCase()
  );

  const selectedMissionSlugs = mergeSoloAndTeamSlugs(personalMissionSlugs, team);

  useEffect(() => {
    if (!participant) {
      setTeam(null);
      return;
    }
    let active = true;
    const loadTeam = () => {
      void fetchTeamForParticipant(participant.participantId).then((loaded) => {
        if (active) setTeam(loaded);
      });
    };
    loadTeam();
    const onFocus = () => loadTeam();
    window.addEventListener("focus", onFocus);
    window.addEventListener(TEAM_UPDATED_EVENT, onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(TEAM_UPDATED_EVENT, onFocus);
    };
  }, [participant]);

  useEffect(() => {
    if (!participant) return;
    const soloOnly = personalMissionSlugs.filter(isSoloEventSlug);
    try {
      window.localStorage.setItem(
        getMissionStorageKey(participant.participantId),
        JSON.stringify(soloOnly)
      );
    } catch {
      // Ignore storage errors
    }
    const merged = mergeSoloAndTeamSlugs(soloOnly, team);
    if (getApiToken()) {
      void callBackendApi("participant_save_solo", {
        selectedEvents: merged,
        lock: false,
      });
      return;
    }
    if (isProtectedBackendRequired()) return;
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase
        .from("participants")
        .update({
          selected_events: merged,
          updated_at: new Date().toISOString(),
        })
        .eq("participant_id", participant.participantId.trim().toUpperCase());
    }
  }, [participant, personalMissionSlugs, team]);

  const handleToggleMission = useCallback(
    (ev: EventItem): { ok: boolean; error?: string } => {
      if (ev.mode !== "solo") {
        if (!team) {
          return {
            ok: false,
            error: `Create a team in your Profile first to select Team events like "${ev.title}" (the creator becomes Team Leader).`,
          };
        }
        if (!isTeamLeader) {
          const leader = team.members.find(
            (m) => m.participantId.toUpperCase() === team.leaderId.toUpperCase()
          );
          return {
            ok: false,
            error: `Only your Team Leader (${leader?.fullName ?? team.leaderId}) can select or remove Team events. You can select Solo events for yourself.`,
          };
        }
        if (team.isLocked) {
          return {
            ok: false,
            error: "Your team's missions are already confirmed & locked.",
          };
        }
        const currentTeamSlugs = team.selectedEvents.filter(isTeamEventSlug);
        if (currentTeamSlugs.includes(ev.slug)) {
          const nextSlugs = currentTeamSlugs.filter((s) => s !== ev.slug);
          void updateTeamSelectedEvents(team, nextSlugs).then(setTeam);
          return { ok: true };
        }
        const clash = findClashingMission(ev, selectedMissionSlugs);
        if (clash) {
          return {
            ok: false,
            error: `Cannot add "${ev.title}" — overlaps with "${clash.title}" (Day ${clash.day}, ${formatTimeRange(clash)}).`,
          };
        }
        const nextSlugs = [...currentTeamSlugs, ev.slug];
        void updateTeamSelectedEvents(team, nextSlugs).then(setTeam);
        return { ok: true };
      }

      // Solo event: current logged-in user only
      if (participant && getLockedParticipantRecord(participant.participantId)) {
        return {
          ok: false,
          error: "Your solo missions are already confirmed & locked. No further solo changes or additions are allowed.",
        };
      }
      const currentSoloSlugs = personalMissionSlugs.filter(isSoloEventSlug);
      if (currentSoloSlugs.includes(ev.slug)) {
        setPersonalMissionSlugs((prev) => prev.filter((s) => s !== ev.slug));
        return { ok: true };
      }
      const clash = findClashingMission(ev, selectedMissionSlugs);
      if (clash) {
        return {
          ok: false,
          error: `Cannot add "${ev.title}" — overlaps with "${clash.title}" (Day ${clash.day}, ${formatTimeRange(clash)}).`,
        };
      }
      setPersonalMissionSlugs((prev) => [...prev.filter(isSoloEventSlug), ev.slug]);
      return { ok: true };
    },
    [participant, team, isTeamLeader, personalMissionSlugs, selectedMissionSlugs]
  );

  const handleRemoveMission = useCallback(
    (slug: string) => {
      if (isTeamEventSlug(slug)) {
        if (!team || !isTeamLeader || team.isLocked) return;
        const nextSlugs = team.selectedEvents.filter((s) => s !== slug);
        void updateTeamSelectedEvents(team, nextSlugs).then(setTeam);
        return;
      }
      if (participant && getLockedParticipantRecord(participant.participantId)) return;
      setPersonalMissionSlugs((prev) => prev.filter((s) => s !== slug));
    },
    [participant, team, isTeamLeader]
  );

  const handleResetMissions = useCallback(() => {
    if (!participant) return;
    if (getLockedParticipantRecord(participant.participantId)) return;
    const seededSolo = seedRegisteredMissionSlugs(participant.eventTitles).filter(isSoloEventSlug);
    setPersonalMissionSlugs(seededSolo);
  }, [participant]);

  const handleAuthenticated = useCallback(
    (p: LoggedInParticipant) => {
      setParticipant(p);
      const localSolo = readStoredMissionSlugs(p.participantId, p.eventTitles).filter(
        isSoloEventSlug
      );
      setPersonalMissionSlugs(localSolo);
      void fetchTeamForParticipant(p.participantId).then(setTeam);
      if (getApiToken()) {
        void callBackendApi<{ participant?: { selected_events?: string[] } }>(
          "participant_read_self"
        ).then((res) => {
          const remote = res.data?.participant?.selected_events;
          if (res.ok && Array.isArray(remote)) {
            const remoteSolo = remote.filter(isSoloEventSlug);
            if (remoteSolo.length > 0 && localSolo.length === 0) {
              setPersonalMissionSlugs(remoteSolo);
            }
          }
        });
      } else if (!isProtectedBackendRequired()) {
        const supabase = getSupabaseClient();
        if (supabase) {
          void supabase
            .from("participants")
            .select("selected_events")
            .eq("participant_id", p.participantId.trim().toUpperCase())
            .maybeSingle()
            .then(({ data }) => {
              if (data && Array.isArray(data.selected_events)) {
                const remoteSolo = (data.selected_events as string[]).filter(isSoloEventSlug);
                if (remoteSolo.length > 0 && localSolo.length === 0) {
                  setPersonalMissionSlugs(remoteSolo);
                }
              }
            });
        }
      }
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(p));
      } catch {
        // Ignore sessionStorage errors
      }
      navigateTo("dashboard");
    },
    [navigateTo]
  );

  const handleSignOut = useCallback(() => {
    void logoutBackendSession();
    setParticipant(null);
    setTeam(null);
    setPersonalMissionSlugs([]);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    navigateTo("home");
  }, [navigateTo]);

  const handleOpenLoginOrDashboard = useCallback(() => {
    if (participant) {
      navigateTo("dashboard");
    } else if (adminSession) {
      navigateTo("admin");
    } else {
      setLoginMode("participant");
      navigateTo("dashboard");
    }
  }, [participant, adminSession, navigateTo]);

  useEffect(() => {
    const syncAdmin = () => setAdminSession(readAdminSession());
    window.addEventListener("storage", syncAdmin);
    return () => window.removeEventListener("storage", syncAdmin);
  }, []);

  const handleSwitchToAdmin = useCallback(() => {
    if (adminSession) {
      navigateTo("admin");
    } else {
      setLoginMode("admin");
      navigateTo("dashboard");
    }
  }, [adminSession, navigateTo]);

  const handleAdminAuthenticated = useCallback(
    (session: AdminSession) => {
      setAdminSession(session);
      writeAdminSession(session);
      navigateTo("admin");
    },
    [navigateTo]
  );

  const handleAdminSignOut = useCallback(() => {
    void logoutBackendSession();
    setAdminSession(null);
    writeAdminSession(null);
    navigateTo("home");
  }, [navigateTo]);

  const tour = useGajaTour(page, showIntro, navigateTo);
  const canGuide = !showIntro && !selectedEvent;
  const guidedNavigate = tour.active ? tour.follow : navigateTo;
  const locked = participant ? getLockedParticipantRecord(participant.participantId) : null;
  const confirmed = [...new Set([...(locked?.lockedSlugs ?? []), ...(team?.isLocked ? team.selectedEvents : [])])];
  const companion = {
    replay: tour.replay,
    showEvent: setSelectedEvent,
    login: handleOpenLoginOrDashboard,
    user: participant?.participantId || "guest",
    name: participant?.fullName.split(" ")[0],
    team: team?.teamName || participant?.teamName,
    collegeName: participant?.collegeName,
    confirmed,
    slugs: [...new Set([...confirmed, ...selectedMissionSlugs])],
    navigate: navigateTo,
    page,
  };

  const renderPage = () => {
    switch (page) {
      case "about":
        return (
          <AboutPage
            participant={participant}
            onNavigatePage={navigateTo}
            onOpenEventsWithFilter={openEventsWithFilter}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "events":
        return (
          <EventsPage
            guided={tour.active}
            preset={eventPreset}
            onClearPreset={clearEventPreset}
            participant={participant}
            team={team}
            isTeamLeader={isTeamLeader}
            selectedMissionSlugs={selectedMissionSlugs}
            onToggleMission={handleToggleMission}
            onSelectEvent={setSelectedEvent}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "clubs":
        return (
          <ClubsPage
            participant={participant}
            onSelectEvent={setSelectedEvent}
            onOpenEventsWithFilter={openEventsWithFilter}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "schedule":
        return (
          <SchedulePage
            participant={participant}
            onSelectEvent={setSelectedEvent}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "venues":
        return (
          <SchedulePage
            participant={participant}
            onSelectEvent={setSelectedEvent}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "register":
        return (
          <RegisterPage
            participant={participant}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "team":
        return <TeamPage />;
      case "contact":
        return (
          <ContactPage
            participant={participant}
            onNavigatePage={navigateTo}
            onSelectEvent={setSelectedEvent}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "cart":
        return (
          <CartPage
            participant={participant}
            team={team}
            isTeamLeader={isTeamLeader}
            onTeamChanged={setTeam}
            selectedSlugs={selectedMissionSlugs}
            onRemoveMission={handleRemoveMission}
            onResetMissions={handleResetMissions}
            onSelectEvent={setSelectedEvent}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "results":
        return <ResultsPage companion={companion} onGajaData={setResultsGajaData} />;
      case "sponsors":
        return <SponsorsPage onNavigatePage={navigateTo} />;
      case "special":
        return <SpecialAppearancePage onNavigatePage={navigateTo} />;
      case "admin":
        if (adminSession) {
          return (
            <AdminPage
              admin={adminSession}
              onNavigatePage={navigateTo}
              onSignOut={handleAdminSignOut}
            />
          );
        }
        return (
          <LoginModal
            open
            asPage
            initialMode="admin"
            onClose={() => navigateTo("home")}
            onAuthenticated={handleAuthenticated}
            onAdminAuthenticated={handleAdminAuthenticated}
          />
        );
      case "dashboard":
        if (participant) {
          return (
            <Dashboard
              participant={participant}
              team={team}
              isTeamLeader={isTeamLeader}
              onTeamChanged={setTeam}
              selectedSlugs={selectedMissionSlugs}
              onToggleMission={handleToggleMission}
              onResetMissions={handleResetMissions}
              onSelectEvent={setSelectedEvent}
              onBackHome={() => navigateTo("events")}
              onSignOut={handleSignOut}
            />
          );
        }
        if (adminSession) {
          return (
            <AdminPage
              admin={adminSession}
              onNavigatePage={navigateTo}
              onSignOut={handleAdminSignOut}
            />
          );
        }
        return (
          <LoginModal
            open
            asPage
            initialMode={loginMode}
            onClose={() => navigateTo("home")}
            onAuthenticated={handleAuthenticated}
            onAdminAuthenticated={handleAdminAuthenticated}
          />
        );
      case "home":
      default:
        return (
          <Home
            participant={participant}
            onOpenLogin={handleOpenLoginOrDashboard}
            onNavigatePage={navigateTo}
          />
        );
    }
  };

  return (
    <>
      {showIntro ? (
        <OdinforceIntro
          onExitStart={handleIntroExitStart}
          onComplete={handleIntroComplete}
        />
      ) : null}

      <div
        inert={showIntro || undefined}
        aria-hidden={showIntro || undefined}
        style={{ backgroundColor: "var(--bg-page)", color: "var(--text-primary)" }}
        className={`relative min-h-screen w-full overflow-x-clip ${
          showIntro
            ? introExiting
              ? "intro-app-shell intro-app-shell--revealing"
              : "intro-app-shell intro-app-shell--hidden"
            : ""
        }`}
      >
      {/* Fixed Header: Top-Left TRACES Triangle Logo + Page Title + Top-Right Runic Sidebar Button */}
      <Navbar
        pageTitle={
          page === "admin" && adminSession
            ? adminSession.role === "Admin"
              ? "Master Control"
              : adminSession.role === "Coordinator"
                ? "Jury Portal"
                : `${adminSession.role} Portal`
            : PAGE_TITLES[page]
        }
        participant={participant}
        isSignedIn={Boolean(participant || adminSession)}
        sidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen((prev) => !prev)}
        onNavigateHome={() => navigateTo("home")}
        onSignOut={adminSession && !participant ? handleAdminSignOut : handleSignOut}
      />

      {/* Right Sidebar Navigation Drawer */}
      <Sidebar
        guided={tour.active}
        activePage={page}
        participant={participant}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigatePage={guidedNavigate}
        onOpenLogin={handleOpenLoginOrDashboard}
        onSignOut={handleSignOut}
      />

      {/* Shared atmospheric background across non-home/non-team routes (TeamPage uses its own pillar bg) */}
      {!showIntro && page !== "home" && page !== "team" ? (
        visualConfig.livingBifrost && page !== "admin" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
          >
            <BifrostEnvironment
              intensity={
                page === "clubs"
                  ? 0.85
                  : page === "results"
                    ? 0.7
                    : page === "events"
                      ? 0.55
                      : page === "dashboard"
                        ? 0.35
                        : page === "schedule" || page === "venues"
                          ? 0.3
                          : page === "register" || page === "cart" || page === "contact"
                            ? 0.25
                            : 0.45
              }
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
          >
            <img
              src={
                page === "events" || page === "schedule" || page === "about" || page === "cart"
                  ? "/brand/sbg.jpg"
                  : "/brand/background.jpg"
              }
              alt=""
              draggable={false}
              className="h-full w-full object-cover object-center opacity-70"
            />
            <div
              style={{
                background:
                  "radial-gradient(ellipse at 50% 35%, rgba(6, 11, 13, 0.42) 0%, rgba(5, 9, 11, 0.78) 100%)",
              }}
              className="absolute inset-0"
            />
          </div>
        )
      ) : null}

      {/* Active Page (only mounted after intro completes so hero logo & relic animations start fresh) */}
      <div
        data-bifrost-page={visualConfig.livingBifrost ? page : undefined}
        className="relative z-10 w-full"
      >
        {renderPage()}
        {!showIntro && tour.active && (
          <GajaTour
            key={tour.step}
            tour={tour}
            signedIn={!!participant}
            menuOpen={sidebarOpen}
            onExit={() => {
              setSidebarOpen(false);
              tour.finish();
            }}
          />
        )}
        {canGuide && !tour.active && !tour.hidden && (
          <GajaPet
            key={companion.user}
            companion={companion}
            {...(page === "results" ? resultsGajaData : { leaderboard: [] })}
          />
        )}
      </div>

      {/* Floating Notched Bottom Navigation Bar (shown on all pages) */}
      {showIntro ? null : (
        <BottomNav
          guided={tour.active}
          activePage={page}
          participant={participant}
          cartCount={selectedMissionSlugs.length}
          onNavigatePage={guidedNavigate}
          onOpenLogin={
            tour.active
              ? () => {
                  setLoginMode("participant");
                  tour.follow("dashboard");
                }
              : handleOpenLoginOrDashboard
          }
        />
      )}

      {/* Fixed Bottom-Left Circular Gold Helpline Button */}
      <HelplineButton onJumpToContact={() => navigateTo("contact")} />

      {/* Event Details Modal */}
      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />

      {/* Thor lightning + trailing sparks cursor (desktop fine pointer) & touch ripple (mobile) */}
      {showIntro ? null : <CustomCursor pointerRef={pointerRef} />}
      {showIntro ? null : <TouchRipple />}

      {/* Minimal floating right-edge portfolio scrollbar */}
      {showIntro ? null : <ScrollProgressBar />}
      </div>
    </>
  );
}
