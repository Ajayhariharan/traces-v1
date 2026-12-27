import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

interface SheetParticipant {
  participantId: string;
  fullName: string;
  email: string;
  gender: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  phoneLast10: string;
  dob: string;
  eventTitles: string[];
  teamName: string;
  accommodationRequired: string;
  paymentStatus: string;
}

function readEnvLocal(rootDir: string): Record<string, string> {
  const envPath = path.join(rootDir, ".env.local");
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val.replace(/\\n/g, "\n");
  }
  return out;
}

function normPhone(raw: string): string | null {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return d.slice(-10);
}

function normDob(raw: string): string | null {
  const t = String(raw || "").trim();
  if (!t) return null;
  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return t;
  const dmy = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  return null;
}

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

let tokenCache: { token: string; expMs: number } | null = null;

async function getAccessToken(email: string, privateKey: string): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expMs - 60_000) return tokenCache.token;
  const nowSec = Math.floor(Date.now() / 1000);
  const b64 = (v: string) => Buffer.from(v).toString("base64url");
  const unsigned =
    `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.` +
    b64(
      JSON.stringify({
        iss: email,
        scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
        aud: "https://oauth2.googleapis.com/token",
        exp: nowSec + 3600,
        iat: nowSec,
      })
    );
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(privateKey, "base64url")}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!res.ok) throw new Error(`OAuth token error (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in?: number };
  tokenCache = { token: json.access_token, expMs: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return json.access_token;
}

function parseRows(values: unknown[][]): SheetParticipant[] {
  if (values.length < 2) return [];
  const headers = (values[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase().replace(/\s+/g, " "));
  const col = (fn: (h: string) => boolean) => headers.findIndex(fn);
  const iId = col((h) => h.includes("participant id"));
  const iName = col((h) => h === "name of the participant" || h === "full name");
  const iEmail = col((h) => h === "email address" || h === "email" || h.includes("mail"));
  const iGender = col((h) => h === "gender");
  const iCollege = (() => {
    const exact = col(
      (h) =>
        h.startsWith("college/institution") ||
        h === "college name" ||
        h === "name of the college" ||
        h === "institution name" ||
        h === "college"
    );
    return exact !== -1 ? exact : col((h) => h.includes("college") || h.includes("institution"));
  })();
  const iDept = col((h) => h === "department");
  const iYear = col((h) => h === "year of study" || h === "year");
  const iPhone = col((h) => h === "mobile number" || h === "phone number");
  const iDob = col((h) => h.includes("birth") || h === "dob");
  const iEvents = col((h) => h === "event participation" || h === "events");
  const iTeam = col((h) => h.includes("team name") || h === "team" || h === "contingent");
  const iTxn = col((h) => h.startsWith("payment transaction id"));
  const iAcc = col((h) => h.startsWith("is accommodation required"));
  if (iId === -1) return [];

  const list: SheetParticipant[] = [];
  for (let i = 1; i < values.length; i += 1) {
    const r = values[i] ?? [];
    const pid = String(r[iId] ?? "").trim().toUpperCase();
    if (!pid) continue;
    const rawEvents = iEvents !== -1 ? String(r[iEvents] ?? "") : "";
    const txn = iTxn !== -1 ? String(r[iTxn] ?? "").trim() : "";
    list.push({
      participantId: pid,
      fullName: (iName !== -1 ? String(r[iName] ?? "").trim() : "") || pid,
      email: iEmail !== -1 ? String(r[iEmail] ?? "").trim().toLowerCase() : "",
      gender: iGender !== -1 ? String(r[iGender] ?? "").trim() : "",
      collegeName: (iCollege !== -1 ? String(r[iCollege] ?? "").trim() : "") || "Participating College",
      department: iDept !== -1 ? String(r[iDept] ?? "").trim() : "",
      yearOfStudy: iYear !== -1 ? String(r[iYear] ?? "").trim() : "",
      phoneLast10: iPhone !== -1 ? normPhone(String(r[iPhone] ?? "")) ?? "" : "",
      dob: iDob !== -1 ? normDob(String(r[iDob] ?? "")) ?? "" : "",
      eventTitles: rawEvents
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean),
      teamName: iTeam !== -1 ? String(r[iTeam] ?? "").trim() : "",
      accommodationRequired: iAcc !== -1 ? String(r[iAcc] ?? "").trim() : "",
      paymentStatus: txn ? "submitted" : "pending",
    });
  }
  return list;
}

export function tracesSheetsApiPlugin(): Plugin {
  return {
    name: "traces-sheets-api-middleware",
    configureServer(server) {
      server.middlewares.use("/api/lookup", async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }
        try {
          const env = readEnvLocal(server.config.root);
          const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
          const privateKey = env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
          const sheetId = env.GOOGLE_SHEETS_SPREADSHEET_ID;
          const range = env.GOOGLE_SHEETS_RANGE || "Form responses 1!A:Z";
          if (!email || !privateKey || !sheetId) {
            res.statusCode = 503;
            res.end(JSON.stringify({ error: "Google Sheet service account not configured in .env.local." }));
            return;
          }

          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as {
            action?: string;
            adminId?: string;
            adminPassword?: string;
            participantId?: string;
            email?: string;
            secret?: string;
          };

          if (body.action === "admin_list") {
            const adminId = String(body.adminId ?? "").trim().toLowerCase();
            const adminPassword = String(body.adminPassword ?? "").trim();
            const expectedPass = String(
              env.MASTER_ADMIN_PASSCODE || env.VITE_MASTER_ADMIN_PASSCODE || "imxeus95"
            ).trim();
            if (adminId !== "imxeus@gmail.com" || !adminPassword || !safeEqual(adminPassword, expectedPass)) {
              res.statusCode = 401;
              res.end(JSON.stringify({ error: "Unauthorized admin credentials" }));
              return;
            }

            const token = await getAccessToken(email, privateKey);
            const url = new URL(
              `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
            );
            url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
            const sRes = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
            if (!sRes.ok) {
              res.statusCode = 503;
              res.end(JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }));
              return;
            }
            const data = (await sRes.json()) as { values?: unknown[][] };
            const rawList = parseRows(data.values ?? []);
            const participants = rawList.map((p) => {
              const teamMembers = p.teamName
                ? rawList
                    .filter(
                      (m) =>
                        m.teamName &&
                        m.teamName.toLowerCase() === p.teamName.toLowerCase() &&
                        m.collegeName.toLowerCase() === p.collegeName.toLowerCase()
                    )
                    .map((m) => ({
                      participantId: m.participantId,
                      fullName: m.fullName,
                      department: m.department,
                      yearOfStudy: m.yearOfStudy,
                    }))
                : [];
              return {
                participantId: p.participantId,
                fullName: p.fullName,
                dob: p.dob || undefined,
                gender: p.gender,
                collegeName: p.collegeName,
                department: p.department,
                yearOfStudy: p.yearOfStudy,
                maskedMobile: p.phoneLast10 ? `+91 ${p.phoneLast10}` : "Not provided",
                email: p.email || undefined,
                eventTitles: p.eventTitles,
                teamName: p.teamName || "",
                teamMembers,
                accommodationRequired: p.accommodationRequired,
                paymentStatus: p.paymentStatus,
              };
            });
            res.statusCode = 200;
            res.end(JSON.stringify({ authenticated: true, participants }));
            return;
          }

          if (body.action === "participant_count") {
            const token = await getAccessToken(email, privateKey);
            const url = new URL(
              `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
            );
            url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
            const sRes = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
            if (!sRes.ok) {
              res.statusCode = 503;
              res.end(JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }));
              return;
            }
            const data = (await sRes.json()) as { values?: unknown[][] };
            const participants = parseRows(data.values ?? []);
            res.statusCode = 200;
            res.end(JSON.stringify({ count: participants.length }));
            return;
          }

          if (body.action === "participant_info") {
            const targetPid = String(body.participantId ?? "").trim().toUpperCase();
            const targetEmail = String(body.email ?? "").trim().toLowerCase();
            if (!targetPid || !targetEmail) {
              res.statusCode = 400;
              res.end(JSON.stringify({ found: false, error: "Both TRACES ID and Gmail ID are required." }));
              return;
            }
            const token = await getAccessToken(email, privateKey);
            const url = new URL(
              `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
            );
            url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
            const sRes = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
            if (!sRes.ok) {
              res.statusCode = 503;
              res.end(JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }));
              return;
            }
            const data = (await sRes.json()) as { values?: unknown[][] };
            const participants = parseRows(data.values ?? []);
            const found = participants.find((p) => p.participantId === targetPid);
            if (!found || !found.email || !safeEqual(targetEmail, found.email)) {
              res.statusCode = 401;
              res.end(
                JSON.stringify({
                  found: false,
                  error: "TRACES ID and Gmail ID do not match our registration records.",
                })
              );
              return;
            }
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                found: true,
                participant: {
                  participantId: found.participantId,
                  fullName: found.fullName,
                  collegeName: found.collegeName,
                  department: found.department,
                  yearOfStudy: found.yearOfStudy,
                },
              })
            );
            return;
          }

          const pid = String(body.participantId ?? "").trim().toUpperCase();
          const secret = String(body.secret ?? "").trim();
          if (!pid || secret.length < 8) {
            res.statusCode = 401;
            res.end(JSON.stringify({ error: "Details don't match" }));
            return;
          }

          const token = await getAccessToken(email, privateKey);
          const url = new URL(
            `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
          );
          url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
          const sRes = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
          if (!sRes.ok) {
            res.statusCode = 503;
            res.end(JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }));
            return;
          }
          const data = (await sRes.json()) as { values?: unknown[][] };
          const participants = parseRows(data.values ?? []);
          const found = participants.find((p) => p.participantId === pid);
          if (!found) {
            res.statusCode = 401;
            res.end(JSON.stringify({ error: "Details don't match" }));
            return;
          }

          const matched = found.dob
            ? Boolean(normDob(secret) && safeEqual(normDob(secret)!, found.dob))
            : Boolean(normPhone(secret) && found.phoneLast10 && safeEqual(normPhone(secret)!, found.phoneLast10));

          if (!matched) {
            res.statusCode = 401;
            res.end(JSON.stringify({ error: "Details don't match" }));
            return;
          }

          const teamMembers = found.teamName
            ? participants
                .filter(
                  (p) =>
                    p.teamName &&
                    p.teamName.toLowerCase() === found.teamName.toLowerCase() &&
                    p.collegeName.toLowerCase() === found.collegeName.toLowerCase()
                )
                .map((p) => ({
                  participantId: p.participantId,
                  fullName: p.fullName,
                  department: p.department,
                  yearOfStudy: p.yearOfStudy,
                }))
            : [];

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              authenticated: true,
              participant: {
                participantId: found.participantId,
                fullName: found.fullName,
                gender: found.gender,
                collegeName: found.collegeName,
                department: found.department,
                yearOfStudy: found.yearOfStudy,
                maskedMobile: found.phoneLast10 ? `+91 ${found.phoneLast10}` : "Not provided",
                email: found.email || undefined,
                eventTitles: found.eventTitles,
                teamName: found.teamName || undefined,
                teamMembers,
                accommodationRequired: found.accommodationRequired,
                paymentStatus: found.paymentStatus,
              },
            })
          );
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Lookup error" }));
        }
      });
    },
  };
}
