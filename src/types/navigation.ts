export type PageRoute =
  | "home"
  | "about"
  | "events"
  | "clubs"
  | "schedule"
  | "venues"
  | "register"
  | "team"
  | "contact"
  | "dashboard";

export const ROUTE_TO_PATH: Record<PageRoute, string> = {
  home: "/",
  about: "/about",
  events: "/events",
  clubs: "/clubs",
  schedule: "/schedule",
  venues: "/venues",
  register: "/register",
  team: "/team",
  contact: "/contact",
  dashboard: "/dashboard",
};

export function pathToRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";
  switch (clean) {
    case "/about":
      return "about";
    case "/events":
      return "events";
    case "/clubs":
      return "clubs";
    case "/schedule":
      return "schedule";
    case "/venues":
      return "venues";
    case "/register":
      return "register";
    case "/team":
      return "team";
    case "/contact":
      return "contact";
    case "/dashboard":
      return "dashboard";
    default:
      return "home";
  }
}

export interface EventFilterPreset {
  category?: string;
  club?: string;
  venue?: string;
}
