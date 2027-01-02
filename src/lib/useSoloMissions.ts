import { useCallback, useEffect, useRef, useState } from "react";
import type { LoggedInParticipant } from "@/components/LoginModal";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "./backendApi";
import { readSelf } from "./localDb";
import { getSupabaseClient } from "./supabase";
import { isSoloEventSlug } from "./teamDb";

async function saveSelections(id: string, events: string[], lock = false): Promise<{ ok: boolean; error?: string }> {
  if (getApiToken()) {
    const result = await callBackendApi("participant_save_solo", { selectedEvents: events, lock });
    return { ok: result.ok, error: result.ok ? undefined : result.error };
  }
  if (isProtectedBackendRequired()) return { ok: false };
  const result = await getSupabaseClient()?.from("participants")
    .update({ selected_events: events, ...(lock ? { is_locked: true, locked_at: new Date().toISOString() } : {}), updated_at: new Date().toISOString() })
    .eq("participant_id", id).eq("is_locked", false).select("participant_id").maybeSingle();
  return { ok: result?.data?.participant_id === id };
}

export function useSoloMissions(id: string | null) {
  const [profile, setProfile] = useState<LoggedInParticipant | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "saving" | "loadError" | "saveError" | "sessionExpired">("loading");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const revision = useRef(0);
  const saving = useRef(false);
  const participant = profile?.participantId === id ? profile : null;
  const solo = (participant?.selectedEvents ?? []).filter(isSoloEventSlug);

  useEffect(() => {
    setProfile(null);
    setSaveError(null);
    saving.current = false;
    if (!id) return;
    const refresh = async () => {
      if (saving.current) return;
      const request = ++revision.current;
      let expired = false;
      const latest = await readSelf(id).catch((err) => {
        if (err instanceof Error && err.message === "SESSION_EXPIRED") expired = true;
        return null;
      });
      if (request !== revision.current) return;
      setProfile(latest);
      setStatus(latest ? "ready" : expired ? "sessionExpired" : "loadError");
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
    setSaveError(null);
    const next = events.filter(isSoloEventSlug);
    const res = await saveSelections(id, next, lock).catch(() => ({ ok: false, error: undefined }));
    if (request !== revision.current) return false;
    saving.current = false;
    if (res.ok) setProfile({ ...participant, selectedEvents: next, isLocked: lock });
    else setSaveError(res.error ?? null);
    setStatus(res.ok ? "ready" : "saveError");
    return res.ok;
  }, [id, participant]);

  return { participant, solo, changeSolo, status, saveError, retry: () => setReload(n => n + 1) };
}
