export type CollegeGroup = { id: string; name: string; aliases: string[] };
export type Directory = { version: number; groups: CollegeGroup[] };
export type CollegeEdit = { names: string[]; name: string } | { remove: string };

export function cleanName(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export function collegeKey(value: string) {
  return cleanName(value).toUpperCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();
}

export function canGroup(name: string) {
  return !["", "INDEPENDENT", "PARTICIPATING COLLEGE", "N/A", "UNKNOWN"].includes(collegeKey(name));
}

export function collegeIndex(groups: CollegeGroup[]) {
  const index = new Map<string, CollegeGroup>();
  for (const group of groups) {
    for (const name of [group.name, ...group.aliases]) index.set(collegeKey(name), group);
  }
  return index;
}

export function collegeResolver(groups: CollegeGroup[]) {
  const index = collegeIndex(groups);
  return (raw: string) => {
    const name = cleanName(raw || "") || "Independent";
    const key = collegeKey(name) || name;
    const group = index.get(key);
    return group ? { key: group.id, name: group.name } : { key: "name:" + key, name };
  };
}

// Merge complete groups, never alias chains. A display name already in use
// must be explicitly selected so a rename cannot swallow another college.
export function editGroups(groups: CollegeGroup[], edit: CollegeEdit): CollegeGroup[] {
  if ("remove" in edit) {
    if (!groups.some(g => g.id === edit.remove)) throw Error("Unknown college group.");
    return groups.filter(g => g.id !== edit.remove);
  }
  if (!Array.isArray(edit.names) || !edit.names.length || edit.names.length > 500 ||
      ![...edit.names, edit.name].every(n => typeof n === "string" && n.length <= 240 && canGroup(n))) {
    throw Error("Select college names and enter a valid official name.");
  }
  const name = cleanName(edit.name);
  const keys = new Set(edit.names.map(collegeKey));
  const selected = groups.filter(g => [g.name, ...g.aliases].some(n => keys.has(collegeKey(n))));
  const target = collegeIndex(groups).get(collegeKey(name));
  if (target && !selected.includes(target)) throw Error("Select the destination college too.");
  const aliases = new Map<string,string>();
  for (const n of [...edit.names, ...selected.flatMap(g => [g.name, ...g.aliases])]) {
    aliases.set(collegeKey(n), cleanName(n));
  }
  aliases.delete(collegeKey(name));
  return [...groups.filter(g => !selected.includes(g)), {
    id: target?.id ?? selected[0]?.id ?? crypto.randomUUID(), name, aliases: [...aliases.values()]
  }];
}
