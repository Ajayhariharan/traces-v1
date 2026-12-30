import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";

export type AuditCategory = "scoring" | "team" | "participant";

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  category: AuditCategory;
  targetLabel: string;
  details: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export async function recordAuditLog(input: {
  actorName: string;
  actorRole: string;
  action: string;
  category: AuditCategory;
  targetLabel: string;
  details: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const entry: AuditLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actorName: input.actorName.trim() || "System",
    actorRole: input.actorRole.trim() || "User",
    action: input.action,
    category: input.category,
    targetLabel: input.targetLabel,
    details: input.details,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  };

  if (getApiToken()) {
    const res = await callBackendApi("audit_append", {
      entry: {
        actor_name: entry.actorName,
        actor_role: entry.actorRole,
        action: entry.action,
        category: entry.category,
        target_label: entry.targetLabel,
        details: entry.details,
        metadata: entry.metadata ?? {},
        created_at: entry.createdAt,
      },
    });
    if (res.ok) return;
  }
  if (isProtectedBackendRequired()) return;

  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    const { error } = await supabase.from("audit_logs").insert({
      actor_name: entry.actorName,
      actor_role: entry.actorRole,
      action: entry.action,
      category: entry.category,
      target_label: entry.targetLabel,
      details: entry.details,
      metadata: entry.metadata ?? {},
      created_at: entry.createdAt,
    });
    if (error) {
      console.warn("[TRACES AuditLog] Supabase insert failed:", error.message);
    }
  } catch {
    console.warn("Activity log could not be saved.");
  }
}

export async function fetchAuditLogsFromSupabase(): Promise<AuditLogEntry[]> {
  if (getApiToken()) {
    const res = await callBackendApi<{ logs?: unknown[] }>("audit_list");
    if (res.ok && Array.isArray(res.data?.logs)) {
      const mapped = (
        res.data.logs as Array<{
          id: string;
          actor_name: string;
          actor_role: string;
          action: string;
          category: AuditCategory;
          target_label?: string | null;
          details: string;
          metadata?: Record<string, unknown> | null;
          created_at: string;
        }>
      ).map((row) => ({
        id: String(row.id),
        actorName: String(row.actor_name),
        actorRole: String(row.actor_role),
        action: String(row.action),
        category: row.category,
        targetLabel: row.target_label ?? "",
        details: String(row.details),
        metadata: row.metadata ?? {},
        createdAt: String(row.created_at),
      }));

      return mapped;
    }
  }
  if (isProtectedBackendRequired()) throw new Error("Activity logs unavailable.");
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Activity logs unavailable.");
  try {
    const { data, error } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(400);
    if (error || !Array.isArray(data)) {
      if (error) {
        console.warn("[TRACES AuditLog] Supabase fetch failed:", error.message);
      }
      throw new Error("Activity logs unavailable.");
    }
    const mapped: AuditLogEntry[] = (
      data as Array<{
        id: string;
        actor_name: string;
        actor_role: string;
        action: string;
        category: AuditCategory;
        target_label: string;
        details: string;
        metadata?: Record<string, unknown>;
        created_at: string;
      }>
    ).map((r) => ({
      id: String(r.id),
      actorName: String(r.actor_name),
      actorRole: String(r.actor_role),
      action: String(r.action),
      category: r.category,
      targetLabel: String(r.target_label),
      details: String(r.details),
      metadata: r.metadata ?? {},
      createdAt: String(r.created_at),
    }));

    return mapped;
  } catch {
    throw new Error("Activity logs unavailable.");
  }
}
