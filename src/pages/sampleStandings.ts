import { eventsData } from "@/data/events";
import { autoRankEntries, type EventScoreSheet, type ScoreStoreMap } from "@/lib/scoresStore";
import { getSupabaseClient } from "@/lib/supabase";

// Read registrations only. The preview sheets never enter the score store.
export async function loadSampleRounds(collegeName?: string) {
  const client = getSupabaseClient();
  if (!client) throw new Error("Team lookup unavailable");
  const { data, error } = await client.from("teams")
    .select("team_name,college_name,selected_events")
    .eq("is_locked", true)
    .order("team_name")
    .abortSignal(AbortSignal.timeout(8000));
  if (error) throw error;

  const rounds: EventScoreSheet[] = [];
  for (const event of eventsData) {
    const teams = data.filter(team => Array.isArray(team.selected_events)
      && team.selected_events.includes(event.slug)
      && team.college_name?.trim() && team.team_name?.trim());
    if (!teams.length) continue;
    const entries = autoRankEntries(teams.map((team, i) => ({
      id: `sample-${event.slug}-${i}`,
      collegeName: team.college_name,
      teamName: team.team_name,
      score: 75 + (11 + rounds.length * 7 + i * 13) % 24,
      rank: null,
    })));
    rounds.push({ eventSlug: event.slug, published: true, updatedAt: "", entries });
  }

  const preferred = collegeName?.trim().toLowerCase();
  const entries = rounds.flatMap(sheet => sheet.entries);
  const tracked = entries.find(entry => entry.collegeName.trim().toLowerCase() === preferred) ?? entries[0];
  if (!tracked) return null;
  return { rounds, tracked: tracked.collegeName.trim(), round: 1 };
}

export function sampleStandings(rounds: EventScoreSheet[], round: number): ScoreStoreMap {
  return Object.fromEntries(rounds.slice(0, round).map(sheet => [sheet.eventSlug, sheet]));
}
