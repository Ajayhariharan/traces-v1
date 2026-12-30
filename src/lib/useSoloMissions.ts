import { useCallback, useEffect, useRef, useState } from "react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "./backendApi";
import { readSelf } from "./localDb";
import { getSupabaseClient } from "./supabase";
import { isSoloEventSlug, mergeSoloAndTeamSlugs, type TeamRecord } from "./teamDb";

async function saveSelections(id: string, events: string[], lock = false) {
  if (getApiToken()) {
    const result = await callBackendApi("participant_save_solo", { selectedEvents: events, lock });
    return result.ok;
  }
  if (isProtectedBackendRequired()) return false;
  const result = await getSupabaseClient()?.from("participants")
    .update({ selected_events: events, ...(lock ? { is_locked: true, locked_at: new Date().toISOString() } : {}), updated_at: new Date().toISOString() })
    .eq("participant_id", id).eq("is_locked", false).select("participant_id").maybeSingle();
  return result?.data?.participant_id === id;
}

export function useSoloMissions(id: string | null, team: TeamRecord | null) {
  const [profile, setProfile] = useState<LoggedInParticipant | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "saving" | "loadError" | "saveError">("loading");
  const [reload, setReload] = useState(0);
  const revision = useRef(0);
  const saving = useRef(false);
  const participant = profile?.participantId === id ? profile : null;
  const solo = (participant?.selectedEvents ?? []).filter(isSoloEventSlug);

  useEffect(() => {
    setProfile(null);
    saving.current = false;
    if (!id) return;
    const refresh = async () => {
      if (saving.current) return;
      const request = ++revision.current;
      const latest = await readSelf(id).catch(() => null);
      if (request !== revision.current) return;
      setProfile(latest);
      setStatus(latest ? "ready" : "loadError");
    };
    setStatus("loading");
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      revision.current++;
      window.removeEventListener("focus", refresh);
    };
  }, [id, reload]);

  const changeSolo = useCallback(async (events: string[], lock = false) => {
    if (!id || !participant || participant.isLocked || saving.current) return false;
    const request = ++revision.current;
    saving.current = true;
    setStatus("saving");
    const next = mergeSoloAndTeamSlugs(events, team);
    const ok = await saveSelections(id, next, lock).catch(() => false);
    if (request !== revision.current) return false;
    saving.current = false;
    if (ok) setProfile({ ...participant, selectedEvents: next, isLocked: lock });
    setStatus(ok ? "ready" : "saveError");
    return ok;
  }, [id, team, participant]);

  return { participant, solo, changeSolo, status, retry: () => setReload(n => n + 1) };
}
