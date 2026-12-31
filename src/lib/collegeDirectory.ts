import { useCallback, useState } from "react";
import { callBackendApi } from "./backendApi";
import type { Directory } from "../../supabase/functions/_shared/colleges";

export type SavedDirectory = Directory & { canUndo: boolean };
const empty: SavedDirectory = { version: 0, groups: [], canUndo: false };

export function useCollegeDirectory() {
  const [directory, setDirectory] = useState(empty);
  const [available, setAvailable] = useState<boolean | null>(null);
  const accept = useCallback((data: SavedDirectory) => {
    setDirectory(prev => prev.version >= data.version ? prev : data);
    setAvailable(true);
  }, []);
  const refresh = useCallback(async () => {
    const result = await callBackendApi<SavedDirectory>("college_directory");
    if (result.ok && result.data && Array.isArray(result.data.groups)) accept(result.data);
    else setAvailable(false);
  }, [accept]);
  return { directory, available, refresh, accept };
}
