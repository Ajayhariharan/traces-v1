import type { TeamScoreEntry } from "./scoresStore";

export const levels = {
  SAFE: { min: 50, multiplier: 1, seconds: 20 },
  RISK: { min: 100, multiplier: 2, seconds: 30 },
  DANGER: { min: 150, multiplier: 3, seconds: 40 },
  "Double or Nothing": { min: 1, multiplier: 2, seconds: 0 },
  "Jackpot X": { min: 0, multiplier: 0, seconds: 0 },
  "Final X": { min: 1, multiplier: 0, seconds: 0 },
};
export interface Attempt {
  no: number;
  question: string;
  level: keyof typeof levels;
  bid: number;
  bidTime: number;
  tieBid: boolean;
  limit: number;
  answerTime: number;
  minimum: number;
  multiplier: number;
  outcome: "Correct" | "Wrong" | "Pass" | "Late answer";
  remarks: string;
}

export function calculate(a: Attempt, available: number) {
  const rule = levels[a.level];
  const minimum = rule.min || a.minimum;
  const multiplier = rule.multiplier || a.multiplier;
  const limit = rule.seconds || a.limit;
  const pass = a.outcome === "Pass";
  const spent = pass ? 0 : a.bid;
  const earned = a.outcome === "Correct" ? spent * multiplier : 0;
  let error = "";
  if (!a.question.trim()) error = "Enter the round or question.";
  else if (pass && a.bid !== 0) error = "A pass cannot include a bid.";
  else if (!pass) {
    const window = a.tieBid ? 5 : 15;
    if (
      !Number.isSafeInteger(minimum) ||
      minimum < 1 ||
      !(multiplier > 0) ||
      !Number.isFinite(multiplier) ||
      !(limit > 0) ||
      !Number.isFinite(limit)
    )
      error = "Enter the announced special round terms.";
    else if (!Number.isSafeInteger(spent) || spent < minimum)
      error = "Minimum bid is " + minimum + " XP.";
    else if (spent > available) error = "Only " + available + " XP available.";
    else if (!(a.bidTime >= 0 && a.bidTime <= window))
      error = "Bid must be within " + window + " seconds.";
    else if (!(a.answerTime >= 0 && Number.isFinite(a.answerTime))) error = "Enter the answer time.";
    else if (a.answerTime > limit && a.outcome !== "Late answer")
      error = "Time expired. Record a late answer.";
    else if (a.answerTime <= limit && a.outcome === "Late answer") error = "Answer is within the limit.";
    else if (!Number.isSafeInteger(earned) || !Number.isSafeInteger(available - spent + earned))
      error = "Check the reward. XP must be a whole number.";
  }
  return { spent, earned, minimum, multiplier, limit, error };
}

export function ledger(team: TeamScoreEntry) {
  let score = 1000,
    spent = 0,
    earned = 0;
  const history = (team.attempts ?? []).map((a) => {
    const result = calculate(a, score);
    if (!result.error) {
      spent += result.spent;
      earned += result.earned;
      score = 1000 - spent + earned;
    }
    return { ...a, ...result, score, team: team.teamName };
  });
  return { score, spent, earned, history };
}

export function standings(teams: TeamScoreEntry[]) {
  const rows = teams
    .filter(team => !team.absent)
    .map((team) => ({ team, ...ledger(team) }))
    .sort((a, b) => b.score - a.score || (a.team.suddenDeath ?? 0) - (b.team.suddenDeath ?? 0));
  return rows.map(({ team, score, ...totals }, i) => {
    const group = rows.filter((r) => r.score === score);
    const tied = group.length > 1;
    const pending = tied && group.some((r, j) => r.team.suddenDeath !== j + 1);
    const position = pending ? null : i + 1;
    const rank = position === 1 || position === 2 || position === 3 ? position : null;
    const entry: TeamScoreEntry = { ...team, score, rank, attempts: team.attempts ?? [] };
    const status = pending ? "Sudden death" : team.verified ? "Verified" : "Unverified";
    return { entry, ...totals, position, status, tied, groupSize: group.length };
  });
}

export function publicationError(teams: TeamScoreEntry[]) {
  const rows = standings(teams);
  if (!rows.some((r) => r.history.length)) return "Record Connect X auction attempts before publishing.";
  if (rows.some((r) => r.history.some((a) => a.error))) return "Check the Connect X auction log.";
  if (rows.some((r) => !r.position)) return "Resolve all Connect X ties by sudden death.";
  if (
    rows.some(
      (r) => !r.entry.verified || r.entry.score !== teams.find((t) => t.id === r.entry.id)?.score,
    )
  )
    return "Verify all Connect X balances before publishing.";
  return "";
}
