import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { TeamScoreEntry } from "@/lib/scoresStore";
import { calculate, levels, standings, type Attempt } from "@/lib/connectX";

const register = [
  "No.",
  "Attend",
  "Team name",
  "College",
  "Starting XP",
  "Spent",
  "Earned",
  "Final XP",
  "Status",
  "Sudden death order",
  "Rank",
  "Remarks",
];
const audit = [
  "No.",
  "Team name",
  "Round / Question",
  "Level / Special round",
  "Winning bid",
  "Bid time (s)",
  "Tie bid",
  "Limit (s)",
  "Answer (s)",
  "Minimum",
  "Reward ×",
  "Outcome",
  "XP deducted",
  "XP awarded",
  "Balance",
  "Judge remarks",
];
const button =
  "rounded-md bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50";
const table =
  "w-full whitespace-nowrap text-left tabular-nums [&_td]:p-2 [&_th]:p-2 [&_tbody_tr:nth-child(even)]:bg-slate-900";
function Header({ labels }: { labels: string[] }) {
  return (
    <thead className="sticky top-0 bg-indigo-950 text-indigo-100">
      <tr>
        {labels.map((label) => (
          <th key={label}>{label}</th>
        ))}
      </tr>
    </thead>
  );
}

interface Props {
  teams: TeamScoreEntry[];
  change: (teams: TeamScoreEntry[]) => void;
  locked: boolean;
  published: boolean;
  dirty: boolean;
  save: (publish: boolean) => void;
  add: () => void;
}

export function ConnectXPanel({ teams, change, locked, published, save, add, dirty }: Props) {
  const [level, setLevel] = useState<Attempt["level"]>("SAFE");
  const [pass, setPass] = useState(false);
  const [error, setError] = useState("");
  const rule = levels[level];
  const rows = standings(teams.filter((t) => t.teamName.trim()));
  const log = rows.flatMap((r) => r.history).sort((a, b) => a.no - b.no);
  const records = log.map((a) => [
    a.no,
    a.team,
    a.question,
    a.level,
    a.bid,
    a.bidTime,
    a.tieBid ? "Yes" : "No",
    a.limit || "",
    a.outcome === "Pass" ? "" : a.answerTime,
    a.minimum || "",
    a.multiplier || "",
    a.outcome,
    a.spent,
    a.earned,
    a.score,
    a.remarks,
  ]);
  function download() {
    const data = [
      register,
      ...rows.map(({ entry: t, spent, earned, status, position }, i) => [
        i + 1,
        t.teamName,
        t.collegeName,
        1000,
        spent,
        earned,
        t.score,
        status,
        t.suddenDeath ?? "",
        position ?? "",
        t.remarks ?? "",
      ]),
      [],
      audit,
      ...records,
    ];
    const csv = data
      .map((row) =>
        row
          .map((value) => {
            const s = String(value);
            return '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    link.download = "connect-x-jury.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function edit(id: string, patch: Partial<TeamScoreEntry>) {
    change(teams.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const get = (key: string) => String(values.get(key) ?? "").trim();
    const team = rows.find((r) => r.entry.id === get("team"))?.entry;
    if (!team) return setError("Select a named team.");
    const names = rows.map((r) => r.entry.teamName.trim().toLowerCase());
    if (new Set(names).size !== names.length)
      return setError("Give each team a distinct name before recording bids.");
    const a: Attempt = {
      no: log.length + 1,
      question: get("question"),
      level,
      bid: Number(get("bid")),
      bidTime: Number(get("bidTime")),
      tieBid: !!get("tieBid"),
      answerTime: Number(get("answerTime")),
      minimum: rule.min || Number(get("minimum")),
      multiplier: rule.multiplier || Number(get("multiplier")),
      limit: rule.seconds || Number(get("limit")),
      outcome: get("outcome") as Attempt["outcome"],
      remarks: get("remarks"),
    };
    const result = calculate(a, team.score);
    if (result.error) return setError(result.error);
    if (
      log.some(
        (old) =>
          old.question.toLowerCase() === a.question.toLowerCase() &&
          (old.team === team.teamName ||
            (old.outcome !== "Pass" && !pass && level !== "Double or Nothing")),
      )
    )
      return setError("This auction is already recorded. Use a unique round and question number.");
    change(
      teams.map((t) => ({
        ...t,
        verified: false,
        suddenDeath: undefined,
        attempts: t.id === team.id ? [...(t.attempts ?? []), a] : t.attempts,
      })),
    );
    form.reset();
    setLevel("SAFE");
    setPass(false);
    setError("");
  }

  return (
    <section
      className="min-w-0 space-y-4 rounded-xl border border-slate-700 bg-slate-950 p-4 text-xs text-slate-200
    [&_input]:rounded [&_input]:border [&_input]:border-slate-700 [&_input]:bg-slate-900 [&_input]:p-2
    [&_select]:rounded [&_select]:border [&_select]:border-slate-700 [&_select]:bg-slate-900 [&_select]:p-2
    [&_label]:grid [&_label]:gap-1"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-base font-bold text-white">Connect X · XP register</h3>
        {dirty && <span className="text-amber-300">Unsaved changes</span>}
        <button className={button} onClick={download}>
          Export both tables
        </button>
        {!locked && (
          <>
            <button className={button} onClick={add}>
              Add team
            </button>
            <button className={button} onClick={() => save(false)}>
              {published ? "Unpublish" : "Save draft"}
            </button>
            <button className={button} onClick={() => save(true)}>
              {published ? "Update live" : "Publish results"}
            </button>
          </>
        )}
      </div>
      <p>
        Verify balances after the final auction. For each tie, enter the sudden-death order starting at
        1. Recording another attempt resets verification and tie results.
      </p>
      <fieldset disabled={locked} className="min-w-0 overflow-auto max-h-80">
        <table className={table}>
          <Header labels={register} />
          <tbody>
            {teams.map((t, i) => {
              const r = rows.find((row) => row.entry.id === t.id);
              return (
                <tr key={t.id} className={t.absent ? "opacity-60" : undefined}>
                  <td>{i + 1}</td>
                  <td>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => edit(t.id, { absent: !t.absent })}
                      aria-pressed={!t.absent}
                      aria-label={t.absent ? `Mark ${t.teamName || "team"} present` : `Mark ${t.teamName || "team"} absent`}
                      title={t.absent ? "Absent — click to mark Present" : "Present — click to mark Absent"}
                      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-45 ${
                        t.absent
                          ? "border-rose-500/45 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                          : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                      }`}
                    >
                      {t.absent ? <X className="h-3.5 w-3.5 stroke-[2.5]" /> : <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </button>
                  </td>
                  <td>
                    <input
                      aria-label="Team name"
                      value={t.teamName}
                      disabled={!!t.attempts?.length}
                      onChange={(e) => edit(t.id, { teamName: e.target.value, verified: false })}
                    />
                  </td>
                  <td>
                    <input
                      aria-label="College"
                      value={t.collegeName}
                      onChange={(e) => edit(t.id, { collegeName: e.target.value })}
                    />
                  </td>
                  <td>1,000</td>
                  <td>{r?.spent ?? 0}</td>
                  <td>{r?.earned ?? 0}</td>
                  <td className="font-bold text-emerald-300">{r?.entry.score ?? 1000}</td>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={"Verify " + t.teamName}
                      disabled={!r?.position}
                      checked={!!t.verified}
                      onChange={(e) => edit(t.id, { verified: e.target.checked })}
                    />{" "}
                    {r?.status ?? "Unnamed"}
                  </td>
                  <td>
                    {r?.tied && (
                      <select
                        aria-label="Sudden death order"
                        value={t.suddenDeath ?? ""}
                        onChange={(e) =>
                          edit(t.id, {
                            suddenDeath: Number(e.target.value) || undefined,
                            verified: false,
                          })
                        }
                      >
                        <option value="">Pending</option>
                        {Array.from({ length: r.groupSize }, (_, j) => (
                          <option key={j}>{j + 1}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td>{t.absent ? "Absent" : r?.position ?? "—"}</td>
                  <td>
                    <input
                      aria-label="Team remarks"
                      value={t.remarks ?? ""}
                      onChange={(e) => edit(t.id, { remarks: e.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </fieldset>
      {!locked && (
        <form
          onSubmit={record}
          onChange={() => setError("")}
          className="space-y-3 rounded-lg bg-slate-800/60 p-3"
        >
          <div className="flex flex-wrap justify-between gap-2">
            <strong>Attempt #{log.length + 1}</strong>
            <a
              className="text-sky-300 underline"
              href="/rulebooks/connect-x.pdf"
              target="_blank"
              rel="noreferrer"
            >
              Official rulebook
            </a>
          </div>
          <p>
            Concealed bids close at 15s. Tied highest bidders have 5s. Bids are final. No borrowing,
            transfers or sharing. A pass keeps the balance. A late answer loses the bid.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label>
              Team
              <select required name="team" defaultValue="">
                <option value="">Select team</option>
                {rows.map(({ entry: t }) => (
                  <option key={t.id} value={t.id}>
                    {t.teamName} · {t.score} XP
                  </option>
                ))}
              </select>
            </label>
            <label>
              Round / Question
              <input name="question" required placeholder="R1 Q1" />
            </label>
            <label>
              Level / Special round
              <select value={level} onChange={(e) => setLevel(e.target.value as Attempt["level"])}>
                {Object.keys(levels).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Outcome
              <select
                name="outcome"
                required
                defaultValue=""
                onChange={(e) => setPass(e.target.value === "Pass")}
              >
                <option value="">Choose outcome</option>
                {["Correct", "Wrong", "Late answer", "Pass"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {!pass && (
              <>
                <label>
                  Winning bid / wager (XP){rule.min ? " · min " + rule.min : ""}
                  <input type="number" name="bid" min={rule.min || 1} required />
                </label>
                <label>
                  Bid time (s)
                  <input type="number" name="bidTime" min="0" max="15" step="any" required />
                </label>
                <label>
                  Answer time (s){rule.seconds ? " · limit " + rule.seconds + "s" : ""}
                  <input name="answerTime" type="number" min="0" step="any" required />
                </label>
                <label>
                  Tie-break bid (5s)
                  <input type="checkbox" name="tieBid" />
                </label>
                {!rule.min && (
                  <label>
                    Host minimum (XP)
                    <input name="minimum" type="number" min="1" required />
                  </label>
                )}
                {!rule.multiplier && (
                  <label>
                    Host multiplier (×)
                    <input name="multiplier" type="number" step="any" min="0" required />
                  </label>
                )}
                {!rule.seconds && (
                  <label>
                    Host answer limit (s)
                    <input name="limit" type="number" min="1" required />
                  </label>
                )}
              </>
            )}
            <label>
              Judge remarks
              <input name="remarks" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className={button}>Record final attempt</button>
            <span>
              {pass
                ? "No XP change"
                : "Deduct bid first. Correct reward × " + (rule.multiplier || "host multiplier")}
            </span>
            {!published && (
              <span className="text-amber-300">Save the draft to keep recorded attempts.</span>
            )}
          </div>
          {error && (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          )}
        </form>
      )}
      <h3 className="font-bold">Auction log · {log.length} attempts</h3>
      <div className="max-h-96 overflow-auto">
        <table className={table}>
          <Header labels={audit} />
          <tbody>
            {records.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
