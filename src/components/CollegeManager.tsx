import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { callBackendApi, getApiToken } from "@/lib/backendApi";
import type { SavedDirectory, useCollegeDirectory } from "@/lib/collegeDirectory";
import { canGroup, cleanName, collegeKey, collegeResolver, type CollegeEdit } from "../../supabase/functions/_shared/colleges";

type Props = ReturnType<typeof useCollegeDirectory> & { names: string[]; adminName: string };
const button = "cursor-pointer rounded-lg border border-emerald-300/40 px-3 py-2 text-emerald-200 transition hover:bg-emerald-500/15 disabled:opacity-40";
const input = "w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-white";

export function CollegeManager({ names, adminName, directory, available, refresh, accept }: Props) {
  const [open, setOpen] = useState(false);
  const [query, search] = useState("");
  const [chosen, select] = useState<string[]>([]);
  const [official, rename] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, message] = useState("");
  const { groups, version } = directory;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy]);

  const options = useMemo(() => {
    const resolve = collegeResolver(groups);
    const distinct = new Map<string, string>();
    for (const raw of [...names, ...groups.map(g => g.name)]) {
      if (!raw || !canGroup(raw)) continue;
      const { key, name } = resolve(raw);
      distinct.set(key, name);
    }
    return [...distinct.values()].sort((a,b) => a.localeCompare(b));
  }, [names, groups]);
  const suggestions = useMemo(() => {
    const short = new Map(options.map(n => [collegeKey(n), n]));
    return options.flatMap(name => {
      const words = collegeKey(name).split(" ").filter(w => !["OF","AND","THE","&"].includes(w));
      const match = short.get(words.map(w => w[0]).join(""));
      return words.length >= 3 && match ? [[match, name]] : [];
    });
  }, [options]);
  const needLogin = !getApiToken();
  const disabled = busy || !available || (needLogin && !password);
  async function save(edit: CollegeEdit | "undo", prompt: string) {
    if (disabled || !window.confirm(prompt)) return;
    setBusy(true);
    message("");
    let temporary: string | undefined;
    try {
      if (needLogin) {
        const login = await callBackendApi<{token: string}>("admin_login",
          { role: "Admin", name: adminName, passcode: password }, null);
        if (!login.ok || !login.data?.token) throw Error(login.error || "Master Admin login failed.");
        temporary = login.data.token;
      }
      const result = await callBackendApi<SavedDirectory>("college_edit",
        edit === "undo" ? { version, undo: true } : { version, edit }, temporary);
      if (!result.ok || !result.data) {
        if (result.status === 409) { select([]); rename(""); await refresh(); }
        throw Error(result.error || "Unable to save.");
      }
      accept(result.data);
      select([]); rename(""); search("");
      message("Saved. Published standings will update on refresh.");
    } catch (e) {
      message(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      if (temporary) void callBackendApi("logout", {}, temporary);
      setPassword("");
      setBusy(false);
    }
  }
  const target = options.find(n => collegeKey(n) === collegeKey(official) && !chosen.includes(n));
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-3.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
      >
        <span>Manage college names</span>
        {available === false ? <span className="text-amber-200">(Offline)</span> : null}
      </button>

      {open
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="college-manager-title"
              className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
              onClick={() => {
                if (!busy) setOpen(false);
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-800/80 bg-slate-900 text-sm text-slate-200 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
                  <div>
                    <h2 id="college-manager-title" className="text-base font-bold text-emerald-200">
                      Manage college names
                    </h2>
                    {available === false ? (
                      <p className="mt-0.5 text-xs text-amber-200">Directory offline</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setOpen(false)}
                    aria-label="Close dialog"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="admin-scrollbar flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  <p className="text-xs text-slate-300">
                    Case, spacing, commas and periods are handled automatically. Select one name to rename it or several to merge. Changes apply to past and future standings. Original records stay intact.
                  </p>
                  {available === false && (
                    <p role="alert" className="text-xs text-amber-200">
                      College name corrections could not be refreshed. Standings may be provisional. Saving is disabled.{" "}
                      <button className={button} onClick={refresh}>Retry</button>
                    </p>
                  )}
                  <fieldset disabled={busy} className="min-w-0 space-y-3">
                    {suggestions.map(([short, full]) => (
                      <button key={full} className={button} onClick={() => { select([short, full]); rename(full); }}>
                        Review {short} / {full}
                      </button>
                    ))}
                    <input className={input} aria-label="Filter college names" placeholder="Find a college or abbreviation" value={query} onChange={e=>search(e.target.value)} />
                    <div className="admin-scrollbar max-h-52 overflow-y-auto rounded-lg bg-slate-950 p-2">
                      {options.filter(n => collegeKey(n).includes(collegeKey(query)) || chosen.includes(n)).map(n =>
                        <label key={n} className="flex cursor-pointer items-center gap-3 p-2 break-words">
                          <input type="checkbox" checked={chosen.includes(n)} onChange={e=>{
                            const next = e.target.checked ? [...chosen,n] : chosen.filter(item=>item!==n);
                            if (!next.length || !chosen.length || official===n) rename(next[0] || "");
                            select(next);
                          }}/>{n}
                        </label>)}
                      {!options.length && "No college names available yet."}
                    </div>
                    <input className={input} aria-label="Official college name" placeholder="Official college name" maxLength={240} value={official} onChange={e=>rename(e.target.value)} />
                    {target && <p className="text-xs text-amber-200">Select {target} as well to merge into it.</p>}
                    {needLogin && <input className={input} type="password" autoComplete="current-password" aria-label="Master Admin password" placeholder="Confirm Master Admin password to save" value={password} onChange={e=>setPassword(e.target.value)}/>}
                    <div className="flex flex-wrap gap-2">
                      <button className={button} disabled={disabled || !chosen.length || !canGroup(official) || !!target}
                        onClick={()=>save({ names: chosen, name: cleanName(official) }, "Group " + chosen.join(" / ") + " under " + cleanName(official) + "?")}>
                        {chosen.length>1 ? "Merge colleges" : "Save official name"}</button>
                      {directory.canUndo && <button className={button} disabled={disabled} onClick={()=>save("undo","Undo the last saved directory change for everyone?")}>Undo last change</button>}
                    </div>
                    {groups.map(g=><div key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-2">
                      <div><strong>{g.name}</strong><p className="text-xs text-slate-400">{g.aliases.join(" · ")}</p></div>
                      <button className={button} disabled={disabled} onClick={()=>save({remove:g.id},"Restore original names for " + g.name + " and all its aliases?")}>Restore originals</button>
                    </div>)}
                  </fieldset>
                  {notice ? <p role="status" className="text-xs text-amber-200">{notice}</p> : null}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
