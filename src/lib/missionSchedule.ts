import { eventsData, type EventItem } from "@/data/events";

export function normalizeMissionKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0b80-\u0bff]+/g, "");
}

export function getMissionStorageKey(participantId: string): string {
  return `traces_selected_events_v1_${participantId.toUpperCase()}`;
}

export function getEventWindow(ev: EventItem): { start: number; end: number } | null {
  if (!ev.startIso || !ev.endIso) return null;
  const start = Date.parse(ev.startIso);
  const end = Date.parse(ev.endIso);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

export function formatTimeRange(ev: EventItem): string {
  const win = getEventWindow(ev);
  if (!win) return ev.timeDisplay ?? "Time TBA";
  const fmt = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
  return `${fmt.format(win.start)} – ${fmt.format(win.end)}`;
}

export function eventsOverlap(a: EventItem, b: EventItem): boolean {
  if (a.slug === b.slug) return false;
  if (a.day !== b.day) return false;
  const wa = getEventWindow(a);
  const wb = getEventWindow(b);
  if (!wa || !wb) return false;
  return wa.start < wb.end && wb.start < wa.end;
}

export function seedRegisteredMissionSlugs(eventTitles: string[]): string[] {
  const byNorm = new Map<string, EventItem>();
  for (const ev of eventsData) {
    byNorm.set(normalizeMissionKey(ev.title), ev);
    byNorm.set(normalizeMissionKey(ev.slug), ev);
  }
  const initial: string[] = [];
  for (const title of eventTitles) {
    const match = byNorm.get(normalizeMissionKey(title));
    if (match && !initial.includes(match.slug)) {
      const clashes = initial.some((slug) => {
        const existing = eventsData.find((e) => e.slug === slug);
        return existing ? eventsOverlap(existing, match) : false;
      });
      if (!clashes) initial.push(match.slug);
    }
  }
  return initial;
}

export function readStoredMissionSlugs(participantId: string, fallbackTitles: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(getMissionStorageKey(participantId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (s): s is string => typeof s === "string" && eventsData.some((e) => e.slug === s)
        );
      }
    }
  } catch {
    // Ignore storage errors
  }
  return seedRegisteredMissionSlugs(fallbackTitles);
}

export function findClashingMission(
  candidate: EventItem,
  selectedSlugs: string[]
): EventItem | null {
  for (const slug of selectedSlugs) {
    const existing = eventsData.find((e) => e.slug === slug);
    if (existing && eventsOverlap(candidate, existing)) return existing;
  }
  return null;
}

export function getSortedMissions(slugs: string[]): EventItem[] {
  return slugs
    .map((slug) => eventsData.find((ev) => ev.slug === slug))
    .filter((ev): ev is EventItem => Boolean(ev))
    .sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      const wa = getEventWindow(a)?.start ?? 0;
      const wb = getEventWindow(b)?.start ?? 0;
      return wa - wb;
    });
}
