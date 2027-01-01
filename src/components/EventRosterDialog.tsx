import { useLayoutEffect, useRef, useState } from "react";
import { Crown, Pencil } from "lucide-react";
import type { EventItem } from "@/data/events";
import type { TeamRecord } from "@/lib/teamDb";

export function EventRosterDialog({ event, team, onCursorTarget, onCancel, onSave }: {
  event: EventItem;
  team: TeamRecord;
  onCursorTarget: (target: HTMLDialogElement | null) => void;
  onCancel: () => void;
  onSave?: (ids: string[]) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { min, max } = event.teamSize;
  const editing = team.selectedEvents.includes(event.slug);
  const participants = team.members.filter(m => team.eventRosters[event.slug]?.includes(m.participantId));
  const [showList, setShowList] = useState(editing && participants.length > 0);
  const preview = showList || !onSave;
  const [choices, setChoices] = useState(() => team.eventRosters[event.slug] ??
    (team.members.length === min ? team.members.map(m => m.participantId) : []));
  const leader = team.members.find(m => m.participantId.toUpperCase() === team.leaderId.toUpperCase());
  const ids = team.members
    .filter(m => m === leader || choices.includes(m.participantId))
    .map(m => m.participantId);
  const valid = !!leader && ids.length >= min && ids.length <= max;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    // Only descendants of the modal can render above its backdrop.
    onCursorTarget(el);
    return () => {
      onCursorTarget(null);
      el.close();
    };
  }, [onCursorTarget]);

  async function save() {
    if (!onSave || saving || !valid) return;
    setSaving(true);
    setError(false);
    try {
      await onSave(ids);
    } catch {
      setSaving(false);
      setError(true);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="roster-title" aria-describedby="roster-limit"
      onKeyDown={e => e.stopPropagation()}
      onCancel={e => { e.preventDefault(); if (!saving) onCancel(); }}
      className="roster-dialog fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,28rem)] rounded-2xl border border-[#D4B074]/60 bg-[#101c19] p-5 text-[#F2ECE1] shadow-2xl backdrop:bg-black/75">
      <p className="text-xs font-bold uppercase tracking-widest text-[#D4B074]">{preview ? "Participants" : "Choose participants"}</p>
      <h2 id="roster-title" className="mt-2 font-display text-xl font-bold">{event.title}</h2>
      {preview ? (
        <>
          <p id="roster-limit" className="mt-2 text-sm text-[#b4cec3]">
            {participants.length} {participants.length === 1 ? "participant" : "participants"}
          </p>
          <ul data-lenis-prevent className="roster-list -mr-5 min-h-0 max-h-[50dvh] divide-y divide-[#dcb370]/20 overflow-y-auto overscroll-contain pr-5">
            {participants.map(m => (
              <li key={m.participantId} className="flex items-center gap-3 py-3">
                {m.role === "leader" ? (
                  <Crown size={16} className="shrink-0 text-[#f3c777]" aria-label="Team leader" />
                ) : (
                  <span className="mx-[5px] size-1.5 shrink-0 rotate-45 bg-[#bd9c64]" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">{m.fullName}</span>
                <span className="font-mono-hud text-xs tracking-wider text-[#b4cec3]">{m.participantId}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end gap-3 text-sm font-bold">
            {onSave && (
              <button type="button" className="flex items-center gap-2 text-[#efd099]" onClick={() => setShowList(false)}>
                <Pencil size={14} aria-hidden="true" /> Edit participants
              </button>
            )}
            <button type="button" className="rounded-lg bg-[#D4B074] px-4 py-3 text-[#16100c]" onClick={onCancel}>Close</button>
          </div>
        </>
      ) : (
        <>
          <p id="roster-limit" aria-live="polite" className="my-3 text-sm">
            Select {min === max ? `exactly ${max}` : `${min} to ${max}`} members
            <span className="float-right font-bold text-[#6EE7B7]">{ids.length}/{max}</span>
          </p>
          <div data-lenis-prevent className="roster-list -mr-5 min-h-0 max-h-[45dvh] space-y-1.5 overflow-y-auto overscroll-contain pr-5">
            {team.members.map(m => {
              const id = m.participantId;
              const checked = ids.includes(id);
              const disabled = m === leader || saving || (!checked && ids.length >= max);
              return (
                <label key={id} className={`flex items-center gap-3 rounded-lg border p-2.5 text-sm ${
                  checked ? "border-emerald-400/70 bg-emerald-900/50" : "border-white/15"
                } ${m === leader ? "cursor-default" : disabled ? "opacity-50" : "cursor-pointer"}`}>
                  <input type="checkbox" checked={checked} disabled={disabled}
                    className="size-4 shrink-0 accent-emerald-500"
                    onChange={() => setChoices(checked ? ids.filter(x => x !== id) : [...ids, id])} />
                  <span>{m.fullName}{m === leader ? " (Team leader, required)" : ""}
                    <span className="block text-xs text-[#bbccc7]">{id}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {!leader && <p role="alert">Team leader missing. Refresh your team before saving.</p>}
          {ids.length > max && <p role="alert">The leader is required. Deselect another member to meet the limit.</p>}
          {team.members.length < min && <p className="mt-3 text-sm text-amber-200">
            Add {min - team.members.length} more members in your profile first.
          </p>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-200">Could not save participants. Check your team and try again.</p>}
          <div className="mt-5 flex justify-end gap-3 text-sm font-bold">
            <button type="button" disabled={saving} className="px-3" onClick={onCancel}>Cancel</button>
            <button type="button" disabled={saving || !valid}
              className="rounded-lg bg-[#D4B074] px-4 py-3 text-[#16100c] disabled:opacity-40" onClick={save}>
              {saving ? "Saving..." : editing ? "Save participants" : "Add to Cart"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
