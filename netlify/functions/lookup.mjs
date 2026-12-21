import crypto from "node:crypto";

function normPhone(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return d.slice(-10);
}

function normDob(raw) {
  const t = String(raw || "").trim();
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const dmy = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return null;
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

let tokenCache = null;

async function getAccessToken(email, privateKey) {
  if (tokenCache && Date.now() < tokenCache.expMs - 60_000) return tokenCache.token;
  const nowSec = Math.floor(Date.now() / 1000);
  const b64 = (v) => Buffer.from(v).toString("base64url");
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
  const json = await res.json();
  tokenCache = { token: json.access_token, expMs: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return json.access_token;
}

function parseRows(values) {
  if (values.length < 2) return [];
  const headers = (values[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase().replace(/\s+/g, " "));
  const col = (fn) => headers.findIndex(fn);
  const iId = col((h) => h.includes("participant id"));
  const iName = col((h) => h === "name of the participant" || h === "full name");
  const iGender = col((h) => h === "gender");
  const iCollege = col((h) => h.startsWith("college/institution") || h === "college");
  const iDept = col((h) => h === "department");
  const iYear = col((h) => h === "year of study" || h === "year");
  const iPhone = col((h) => h === "mobile number" || h === "phone number");
  const iDob = col((h) => h.includes("birth") || h === "dob");
  const iEvents = col((h) => h === "event participation" || h === "events");
  const iTeam = col((h) => h.includes("team name") || h === "team" || h === "contingent");
  const iTxn = col((h) => h.startsWith("payment transaction id"));
  const iAcc = col((h) => h.startsWith("is accommodation required"));
  if (iId === -1) return [];

  const list = [];
  for (let i = 1; i < values.length; i += 1) {
    const r = values[i] ?? [];
    const pid = String(r[iId] ?? "").trim().toUpperCase();
    if (!pid) continue;
    const rawEvents = iEvents !== -1 ? String(r[iEvents] ?? "") : "";
    const txn = iTxn !== -1 ? String(r[iTxn] ?? "").trim() : "";
    list.push({
      participantId: pid,
      fullName: (iName !== -1 ? String(r[iName] ?? "").trim() : "") || pid,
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

function normalizePrivateKey(raw) {
  let key = String(raw || "").trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  key = key
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();

  const begin = "-----BEGIN PRIVATE KEY-----";
  const end = "-----END PRIVATE KEY-----";
  if (key.includes(begin) && key.includes(end)) {
    const body = key
      .slice(key.indexOf(begin) + begin.length, key.indexOf(end))
      .replace(/\s+/g, "");
    const wrapped = body.match(/.{1,64}/g)?.join("\n") ?? body;
    return `${begin}\n${wrapped}\n${end}\n`;
  }
  return key;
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

    const body = JSON.parse(event.body || "{}");
    const pid = String(body.participantId ?? "").trim().toUpperCase();
    const secret = String(body.secret ?? "").trim();
    if (!pid || secret.length < 8) {
      return {
        statusCode: 401,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "Details don't match" }),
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
    const found = participants.find((p) => p.participantId === pid);
    if (!found) {
      return {
        statusCode: 401,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "Details don't match" }),
      };
    }

    const matched = found.dob
      ? Boolean(normDob(secret) && safeEqual(normDob(secret), found.dob))
      : Boolean(
          normPhone(secret) &&
            found.phoneLast10 &&
            safeEqual(normPhone(secret), found.phoneLast10)
        );

    if (!matched) {
      return {
        statusCode: 401,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "Details don't match" }),
      };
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

    return {
      statusCode: 200,
      headers: jsonHeaders,
      body: JSON.stringify({
        authenticated: true,
        participant: {
          participantId: found.participantId,
          fullName: found.fullName,
          gender: found.gender,
          collegeName: found.collegeName,
          department: found.department,
          yearOfStudy: found.yearOfStudy,
          maskedMobile: found.phoneLast10
            ? `+91 ••••••${found.phoneLast10.slice(-4)}`
            : "Not provided",
          eventTitles: found.eventTitles,
          teamName: found.teamName || undefined,
          teamMembers,
          accommodationRequired: found.accommodationRequired,
          paymentStatus: found.paymentStatus,
        },
      }),
    };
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
