import { useMemo, useState } from "react";
import { callBackendApi, getApiToken } from "@/lib/backendApi";
import type { SavedDirectory, useCollegeDirectory } from "@/lib/collegeDirectory";
import { canGroup, cleanName, collegeKey, collegeResolver, type CollegeEdit } from "../../supabase/functions/_shared/colleges";

type Props = ReturnType<typeof useCollegeDirectory> & { names: string[]; adminName: string };
const button = "rounded-lg border border-emerald-300/40 px-3 py-2 text-emerald-200 disabled:opacity-40";
const input = "w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-white";

export function CollegeManager({ names, adminName, directory, available, refresh, accept }: Props) {
  const [query, search] = useState("");
  const [chosen, select] = useState<string[]>([]);
  const [official, rename] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, message] = useState("");
  const { groups, version } = directory;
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
  return <details className="rounded-2xl border border-emerald-900 bg-slate-900 p-4 text-sm text-slate-200">
    <summary className="cursor-pointer font-semibold text-emerald-200">Manage college names · {groups.length} saved · {suggestions.length} possible matches
      {available === false && <span className="ml-2 text-amber-200">Directory offline</span>}</summary>
    <p className="my-3 text-xs text-slate-300">Case, spacing, commas and periods are handled automatically. Select one name to rename it or several to merge. Changes apply to past and future standings. Original records stay intact.</p>
    {available === false && <p role="alert">College name corrections could not be refreshed. Standings may be provisional. Saving is disabled. <button className={button} onClick={refresh}>Retry</button></p>}
    <fieldset disabled={busy} className="min-w-0 space-y-3">
      {suggestions.map(([short, full]) => <button key={full} className={button} onClick={() => { select([short, full]); rename(full); }}>Review {short} / {full}</button>)}
      <input className={input} aria-label="Filter college names" placeholder="Find a college or abbreviation" value={query} onChange={e=>search(e.target.value)} />
      <div className="max-h-52 overflow-y-auto rounded-lg bg-slate-950 p-2">
        {options.filter(n => collegeKey(n).includes(collegeKey(query)) || chosen.includes(n)).map(n =>
          <label key={n} className="flex items-center gap-3 p-2 break-words">
            <input type="checkbox" checked={chosen.includes(n)} onChange={e=>{
              const next = e.target.checked ? [...chosen,n] : chosen.filter(item=>item!==n);
              if (!next.length || !chosen.length || official===n) rename(next[0] || "");
              select(next);
            }}/>{n}
          </label>)}
        {!options.length && "No college names available yet."}
      </div>
      <input className={input} aria-label="Official college name" placeholder="Official college name" maxLength={240} value={official} onChange={e=>rename(e.target.value)} />
      {target && <p>Select {target} as well to merge into it.</p>}
      {needLogin && <input className={input} type="password" autoComplete="current-password" aria-label="Master Admin password" placeholder="Confirm Master Admin password to save" value={password} onChange={e=>setPassword(e.target.value)}/>}
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={disabled || !chosen.length || !canGroup(official) || !!target}
          onClick={()=>save({ names: chosen, name: cleanName(official) }, "Group " + chosen.join(" / ") + " under " + cleanName(official) + "?")}>
          {chosen.length>1 ? "Merge colleges" : "Save official name"}</button>
        {directory.canUndo && <button className={button} disabled={disabled} onClick={()=>save("undo","Undo the last saved directory change for everyone?")}>Undo last change</button>}
      </div>
      {groups.map(g=><div key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-2">
        <div><strong>{g.name}</strong><p>{g.aliases.join(" · ")}</p></div>
        <button className={button} disabled={disabled} onClick={()=>save({remove:g.id},"Restore original names for " + g.name + " and all its aliases?")}>Restore originals</button>
      </div>)}
    </fieldset>
    <p role="status" className="mt-2 text-amber-200">{notice}</p>
  </details>;
}
