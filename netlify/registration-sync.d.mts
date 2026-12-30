export function syncRegistrations(env: Record<string, string | undefined>): Promise<{
  inserted: number;
  existing: number;
  skipped: number;
}>;
