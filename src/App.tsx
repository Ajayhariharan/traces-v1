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
import type { EventItem } from "@/data/events";
import { getLockedParticipantRecord } from "@/lib/localDb";
import {
  findClashingMission,
  formatTimeRange,
  getMissionStorageKey,
  readStoredMissionSlugs,
  seedRegisteredMissionSlugs,
} from "@/lib/missionSchedule";
import {
  type AdminSession,
  readAdminSession,
  writeAdminSession,
} from "@/lib/scoresStore";
import { AdminPage } from "@/pages/AdminPage";
import { CartPage } from "@/pages/CartPage";
import { Dashboard } from "@/pages/Dashboard";
import { ResultsPage } from "@/pages/ResultsPage";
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
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginMode, setLoginMode] = useState<"participant" | "admin">("participant");
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() => readAdminSession());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [eventPreset, setEventPreset] = useState<EventFilterPreset>({});
  const [participant, setParticipant] = useState<LoggedInParticipant | null>(() =>
    readStoredParticipant()
  );
  const [selectedMissionSlugs, setSelectedMissionSlugs] = useState<string[]>(() => {
    const p = readStoredParticipant();
    return p ? readStoredMissionSlugs(p.participantId, p.eventTitles) : [];
  });
  const [page, setPage] = useState<PageRoute>(() => {
    const initial = pathToRoute(window.location.pathname);
    if (initial === "dashboard" && !readStoredParticipant()) return "home";
    return initial;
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
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = pathToRoute(window.location.pathname);
      if (next !== "home") {
        setShowIntro(false);
        document.documentElement.removeAttribute("data-intro-active");
      }
      if (next === "dashboard" && !readStoredParticipant()) {
        setPage("home");
      } else {
        setPage(next);
      }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback((nextPage: PageRoute) => {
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
  }, []);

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

  useEffect(() => {
    if (!participant) return;
    try {
      window.localStorage.setItem(
        getMissionStorageKey(participant.participantId),
        JSON.stringify(selectedMissionSlugs)
      );
    } catch {
      // Ignore storage errors
    }
  }, [participant, selectedMissionSlugs]);

  const handleToggleMission = useCallback(
    (ev: EventItem): { ok: boolean; error?: string } => {
      if (participant && getLockedParticipantRecord(participant.participantId)) {
        return {
          ok: false,
          error: "Your missions are already confirmed & locked. No further changes or additions are allowed.",
        };
      }
      if (selectedMissionSlugs.includes(ev.slug)) {
        setSelectedMissionSlugs((prev) => prev.filter((s) => s !== ev.slug));
        return { ok: true };
      }
      const clash = findClashingMission(ev, selectedMissionSlugs);
      if (clash) {
        return {
          ok: false,
          error: `Cannot add "${ev.title}" — overlaps with "${clash.title}" (Day ${clash.day}, ${formatTimeRange(clash)}).`,
        };
      }
      setSelectedMissionSlugs((prev) => [...prev, ev.slug]);
      return { ok: true };
    },
    [participant, selectedMissionSlugs]
  );

  const handleRemoveMission = useCallback(
    (slug: string) => {
      if (participant && getLockedParticipantRecord(participant.participantId)) return;
      setSelectedMissionSlugs((prev) => prev.filter((s) => s !== slug));
    },
    [participant]
  );

  const handleResetMissions = useCallback(() => {
    if (!participant) return;
    if (getLockedParticipantRecord(participant.participantId)) return;
    setSelectedMissionSlugs(seedRegisteredMissionSlugs(participant.eventTitles));
  }, [participant]);

  const handleAuthenticated = useCallback(
    (p: LoggedInParticipant) => {
      setParticipant(p);
      setSelectedMissionSlugs(readStoredMissionSlugs(p.participantId, p.eventTitles));
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(p));
      } catch {
        // Ignore sessionStorage errors
      }
      setLoginOpen(false);
      navigateTo("dashboard");
    },
    [navigateTo]
  );

  const handleSignOut = useCallback(() => {
    setParticipant(null);
    setSelectedMissionSlugs([]);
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
      setLoginOpen(true);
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
      setLoginOpen(true);
    }
  }, [adminSession, navigateTo]);

  const handleAdminAuthenticated = useCallback(
    (session: AdminSession) => {
      setAdminSession(session);
      writeAdminSession(session);
      setLoginOpen(false);
      navigateTo("admin");
    },
    [navigateTo]
  );

  const handleAdminSignOut = useCallback(() => {
    setAdminSession(null);
    writeAdminSession(null);
    navigateTo("home");
  }, [navigateTo]);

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
            preset={eventPreset}
            onClearPreset={clearEventPreset}
            participant={participant}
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
            selectedSlugs={selectedMissionSlugs}
            onRemoveMission={handleRemoveMission}
            onResetMissions={handleResetMissions}
            onSelectEvent={setSelectedEvent}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "results":
        return <ResultsPage />;
      case "sponsors":
        return <SponsorsPage onNavigatePage={navigateTo} />;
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
          <Home
            participant={participant}
            onOpenLogin={handleSwitchToAdmin}
            onNavigatePage={navigateTo}
          />
        );
      case "dashboard":
        if (participant) {
          return (
            <Dashboard
              participant={participant}
              selectedSlugs={selectedMissionSlugs}
              onToggleMission={handleToggleMission}
              onResetMissions={handleResetMissions}
              onSelectEvent={setSelectedEvent}
              onBackHome={() => navigateTo("events")}
              onSignOut={handleSignOut}
              onSwitchToAdmin={handleSwitchToAdmin}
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
          <Home
            participant={participant}
            onOpenLogin={handleOpenLoginOrDashboard}
            onNavigatePage={navigateTo}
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
        pageTitle={PAGE_TITLES[page]}
        sidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen((prev) => !prev)}
        onNavigateHome={() => navigateTo("home")}
      />

      {/* Right Sidebar Navigation Drawer */}
      <Sidebar
        activePage={page}
        participant={participant}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigatePage={navigateTo}
        onOpenLogin={handleOpenLoginOrDashboard}
        onSignOut={handleSignOut}
      />

      {/* Shared Welcome-page atmospheric backgrounds (bg & sbg) across all other tabs */}
      {!showIntro && page !== "home" ? (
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
      ) : null}

      {/* Active Page (only mounted after intro completes so hero logo & relic animations start fresh) */}
      <div className="relative z-10 w-full">{renderPage()}</div>

      {/* Floating Notched Bottom Navigation Bar (shown on all pages) */}
      {showIntro ? null : (
        <BottomNav
          activePage={page}
          participant={participant}
          cartCount={selectedMissionSlugs.length}
          onNavigatePage={navigateTo}
          onOpenLogin={handleOpenLoginOrDashboard}
        />
      )}

      {/* Fixed Bottom-Left Circular Gold Helpline Button */}
      <HelplineButton onJumpToContact={() => navigateTo("contact")} />

      {/* Event Details Modal */}
      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />

      {/* Participant / Admin Sign In Modal */}
      <LoginModal
        open={loginOpen}
        initialMode={loginMode}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={handleAuthenticated}
        onAdminAuthenticated={handleAdminAuthenticated}
      />

      {/* Thor lightning + trailing sparks cursor (desktop fine pointer) & touch ripple (mobile) */}
      {showIntro ? null : <CustomCursor pointerRef={pointerRef} />}
      {showIntro ? null : <TouchRipple />}

      {/* Minimal floating right-edge portfolio scrollbar */}
      {showIntro ? null : <ScrollProgressBar />}
      </div>
    </>
  );
}
