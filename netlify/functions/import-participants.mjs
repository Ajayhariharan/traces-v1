import { syncRegistrations } from "../registration-sync.mjs";

export const config = { schedule: "*/5 * * * *" };

export default async function importParticipants() {
  const summary = await syncRegistrations({ ...process.env, VITE_ENABLE_BACKEND_SECURITY: "true" });
  console.info("Registration import", summary);
}
