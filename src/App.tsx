import { useCallback, useEffect, useRef, useState } from "react";
import { CustomCursor } from "@/components/CustomCursor";
import { EventModal } from "@/components/EventModal";
import { LightingCursor, type SharedPointer } from "@/components/LightingCursor";
import { OdinforceIntro } from "@/components/OdinforceIntro";
import { HelpDeskChatbot } from "@/components/HelpDeskChatbot";
import { HelplineButton } from "@/components/HelplineButton";
import { LoginModal, type LoggedInParticipant } from "@/components/LoginModal";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import type { EventItem } from "@/data/events";
import { Dashboard } from "@/pages/Dashboard";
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
const THEME_KEY = "traces_assemble_theme_v1";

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

function readStoredTheme(): "dark" | "light" {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function shouldPlayInitialIntro(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  return pathToRoute(window.location.pathname) === "home";
}

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => readStoredTheme());
  const [showIntro, setShowIntro] = useState<boolean>(() => shouldPlayInitialIntro());
  const [introExiting, setIntroExiting] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [eventPreset, setEventPreset] = useState<EventFilterPreset>({});
  const [participant, setParticipant] = useState<LoggedInParticipant | null>(() =>
    readStoredParticipant()
  );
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

  const isWelcomeFluidActive =
    !showIntro &&
    (page === "home" || page === "events" || page === "clubs" || page === "venues") &&
    !loginOpen &&
    !selectedEvent;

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
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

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

  const handleAuthenticated = useCallback(
    (p: LoggedInParticipant) => {
      setParticipant(p);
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
    } else {
      setLoginOpen(true);
    }
  }, [participant, navigateTo]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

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
          <VenuesPage
            participant={participant}
            onSelectEvent={setSelectedEvent}
            onOpenEventsWithFilter={openEventsWithFilter}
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
        return (
          <TeamStayPage
            participant={participant}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "contact":
        return (
          <ContactPage
            participant={participant}
            onNavigatePage={navigateTo}
            onOpenLogin={handleOpenLoginOrDashboard}
          />
        );
      case "dashboard":
        if (participant) {
          return (
            <Dashboard
              participant={participant}
              onSelectEvent={setSelectedEvent}
              onBackHome={() => navigateTo("events")}
            />
          );
        }
        return (
          <Home
            participant={participant}
            onOpenLogin={handleOpenLoginOrDashboard}
            onNavigatePage={navigateTo}
            showLegacyIntro={false}
          />
        );
      case "home":
      default:
        return (
          <Home
            participant={participant}
            onOpenLogin={handleOpenLoginOrDashboard}
            onNavigatePage={navigateTo}
            showLegacyIntro={false}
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
        className={`relative min-h-screen w-full overflow-x-hidden ${
          showIntro
            ? introExiting
              ? "intro-app-shell intro-app-shell--revealing"
              : "intro-app-shell intro-app-shell--hidden"
            : ""
        }`}
      >
      {/* Fixed Header: Top-Left TRACES Triangle Logo + Top-Right Borderless 3-Line Sidebar Button */}
      <Navbar
        sidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen(true)}
        onNavigateHome={() => navigateTo("home")}
        onNavigatePage={navigateTo}
        onOpenLogin={handleOpenLoginOrDashboard}
      />

      {/* Right Sidebar Navigation Drawer */}
      <Sidebar
        theme={theme}
        activePage={page}
        participant={participant}
        open={sidebarOpen}
        onToggleTheme={handleToggleTheme}
        onClose={() => setSidebarOpen(false)}
        onNavigatePage={navigateTo}
        onOpenLogin={handleOpenLoginOrDashboard}
        onSignOut={handleSignOut}
      />

      {/* Active Page */}
      <div className="w-full">{renderPage()}</div>

      {/* Fixed Bottom-Left Circular Gold Helpline Button */}
      <HelplineButton onJumpToContact={() => navigateTo("contact")} />

      {/* Fixed Bottom-Right Help Desk Chat Icon */}
      <HelpDeskChatbot
        onNavigatePage={navigateTo}
        onSelectEvent={setSelectedEvent}
        onOpenLogin={handleOpenLoginOrDashboard}
      />

      {/* Event Details Modal */}
      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />

      {/* Participant Sign In Modal */}
      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {/* Welcome page uses pure Thor lightning + sparks cursor (no fluid wave); all other views/modals use golden lighting cursor */}
      {showIntro ? null : isWelcomeFluidActive ? (
        <CustomCursor pointerRef={pointerRef} />
      ) : (
        <LightingCursor theme={theme} pointerRef={pointerRef} />
      )}
      </div>
    </>
  );
}
