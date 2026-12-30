import { syncRegistrations } from "../registration-sync.mjs";

export const config = { schedule: "*/5 * * * *" };

export default async function importParticipants() {
  const summary = await syncRegistrations(process.env);
  console.info("Registration import", summary);
}
