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
  | "cart"
  | "results"
  | "sponsors"
  | "special"
  | "dashboard"
  | "admin";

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
  cart: "/cart",
  results: "/results",
  sponsors: "/sponsors",
  special: "/special-appearance",
  dashboard: "/dashboard",
  admin: "/odin",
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
    case "/cart":
      return "cart";
    case "/results":
      return "results";
    case "/sponsors":
      return "sponsors";
    case "/special-appearance":
      return "special";
    case "/dashboard":
      return "dashboard";
    case "/odin":
      return "admin";
    default:
      return "home";
  }
}

export interface EventFilterPreset {
  category?: string;
  club?: string;
  venue?: string;
}
