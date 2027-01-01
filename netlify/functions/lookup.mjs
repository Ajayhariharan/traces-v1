import { loginParticipant } from "../participant-login.mjs";
import crypto from "node:crypto";
import { profileEmails } from "../profile-emails.mjs";

import { getAccessToken, normalizePrivateKey, parseRows } from "../registration-sheet.mjs";

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const jsonHeaders = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: jsonHeaders,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    if (body.action === "profile_emails") {
      const result = await profileEmails(event.headers?.["x-traces-token"], process.env);
      return { statusCode: result.status, headers: jsonHeaders, body: JSON.stringify(result.body) };
    }
    if (!body.action || body.action === "participant_login") {
      const login = await loginParticipant(body, { ...process.env, VITE_ENABLE_BACKEND_SECURITY: "true" });
      return { statusCode: login.status, headers: jsonHeaders, body: JSON.stringify(login.body) };
    }
    const email = String(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "")
      .trim()
      .replace(/^["']|["']$/g, "");
    const privateKey = normalizePrivateKey(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY);
    const sheetId = String(process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "")
      .trim()
      .replace(/^["']|["']$/g, "");
    const range = String(process.env.GOOGLE_SHEETS_RANGE || "Form responses 1!A:Z")
      .trim()
      .replace(/^["']|["']$/g, "");

    if (!email || !privateKey || !sheetId) {
      return {
        statusCode: 503,
        headers: jsonHeaders,
        body: JSON.stringify({
          error: "Google Sheet environment variables are not configured in Netlify.",
        }),
      };
    }


    if (body.action === "participant_count") {
      const token = await getAccessToken(email, privateKey);
      const url = new URL(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
      );
      url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
      const sRes = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!sRes.ok) {
        return {
          statusCode: 503,
          headers: jsonHeaders,
          body: JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }),
        };
      }
      const data = await sRes.json();
      const participants = parseRows(data.values ?? []);
      return {
        statusCode: 200,
        headers: jsonHeaders,
        body: JSON.stringify({ count: participants.length }),
      };
    }

    if (body.action === "participant_info") {
      const targetPid = String(body.participantId ?? "").trim().toUpperCase();
      const targetEmail = String(body.email ?? "").trim().toLowerCase();
      if (!targetPid || !targetEmail) {
        return {
          statusCode: 400,
          headers: jsonHeaders,
          body: JSON.stringify({
            found: false,
            error: "Both TRACES ID and Gmail ID are required.",
          }),
        };
      }
      const token = await getAccessToken(email, privateKey);
      const url = new URL(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/${encodeURIComponent(range)}`
      );
      url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
      const sRes = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!sRes.ok) {
        return {
          statusCode: 503,
          headers: jsonHeaders,
          body: JSON.stringify({ error: `Google Sheets API error (${sRes.status})` }),
        };
      }
      const data = await sRes.json();
      const participants = parseRows(data.values ?? []);
      const found = participants.find((p) => p.participantId === targetPid);
      if (!found || !found.email || !safeEqual(targetEmail, found.email)) {
        return {
          statusCode: 401,
          headers: jsonHeaders,
          body: JSON.stringify({
            found: false,
            error: "TRACES ID and Gmail ID do not match our registration records.",
          }),
        };
      }
      return {
        statusCode: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          found: true,
          participant: {
            participantId: found.participantId,
            fullName: found.fullName,
            collegeName: found.collegeName,
            department: found.department,
            yearOfStudy: found.yearOfStudy,
          },
        }),
      };
    }

    return { statusCode: 400, headers: jsonHeaders, body: JSON.stringify({ error: "Unknown action" }) };
  } catch (err) {
    return {
      statusCode: 500,
      headers: jsonHeaders,
      body: JSON.stringify({
        error: err instanceof Error ? err.message : "Lookup error",
      }),
    };
  }
}
