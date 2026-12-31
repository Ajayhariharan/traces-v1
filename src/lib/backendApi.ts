const TOKEN_KEY = "traces_api_token_v1";

export function getBackendApiUrl(): string | null {
  const explicit = (import.meta.env.VITE_TRACES_API_URL as string | undefined)?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const supa = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  if (!supa) return null;
  return `${supa.replace(/\/$/, "")}/functions/v1/traces-api`;
}

export function isProtectedBackendRequired(): boolean {
  return (
    Boolean(import.meta.env.PROD) &&
    import.meta.env.VITE_ENABLE_BACKEND_SECURITY === "true"
  );
}

export function getApiToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setApiToken(token: string | null): void {
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function callBackendApi<T = Record<string, unknown>>(
  action: string,
  payload: Record<string, unknown> = {},
  token = getApiToken()
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const url = getBackendApiUrl();
  if (!url) return { ok: false, status: 0, error: "Backend API URL not configured" };

  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || "";


  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : {}),
        ...(token ? { "x-traces-token": token } : {}),
      },
      body: JSON.stringify({ action, ...payload }),
    });
    const body = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
    if (res.status === 401 && token === getApiToken()) {
      setApiToken(null);
    }
    if (!res.ok || body.ok === false) {
      return { ok: false, status: res.status, error: body.error || `HTTP ${res.status}` };
    }
    return { ok: true, status: res.status, data: body };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
