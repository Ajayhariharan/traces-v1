import crypto from "node:crypto";

function normPhone(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return d.slice(-10);
}

let tokenCache = null;

export async function getAccessToken(email, privateKey) {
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

export function parseRows(values) {
  if (!values.length) return [];
  const headers = (values[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase().replace(/\s+/g, " "));
  const col = (fn) => headers.findIndex(fn);
  const iId = col((h) => h.includes("participant id"));
  const iName = col((h) => h === "name of the participant" || h === "full name");
  const iEmail = col((h) => h === "email address" || h === "email" || h.includes("mail"));
  const iGender = col((h) => h === "gender");
  const iCollege = (() => {
    const exact = col(
      (h) =>
        h.startsWith("full name of college") ||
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
  if (iId === -1 || iName === -1 || iDob === -1) throw new Error("Missing registration headers");

  const list = [];
  for (let i = 1; i < values.length; i += 1) {
    const r = values[i] ?? [];
    const pid = String(r[iId] ?? "").trim().toUpperCase();
    if (!pid) continue;
    const rawEvents = iEvents !== -1 ? String(r[iEvents] ?? "") : "";
    const txn = iTxn !== -1 ? String(r[iTxn] ?? "").trim() : "";
    list.push({
      participantId: pid,
      fullName: String(r[iName] ?? "").trim(),
      email: iEmail !== -1 ? String(r[iEmail] ?? "").trim().toLowerCase() : "",
      gender: iGender !== -1 ? String(r[iGender] ?? "").trim() : "",
      collegeName: (iCollege !== -1 ? String(r[iCollege] ?? "").trim() : "") || "Participating College",
      department: iDept !== -1 ? String(r[iDept] ?? "").trim() : "",
      yearOfStudy: iYear !== -1 ? String(r[iYear] ?? "").trim() : "",
      phoneLast10: iPhone !== -1 ? normPhone(String(r[iPhone] ?? "")) ?? "" : "",
      dob: iDob !== -1 ? normalizeDob(r[iDob]) ?? "" : "",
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

export function normalizePrivateKey(raw) {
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

export function normalizeDob(value) {
  // Sheets returns true date cells as days since 1899-12-30, independent of display locale.
  if (typeof value === "number") {
    if (!Number.isInteger(value) || value <= 0 || value > 100000) return null;
    return new Date(Date.UTC(1899, 11, 30) + value * 86400000).toISOString().slice(0, 10);
  }
  const raw = String(value ?? "").trim();
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const iso = match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : raw;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}


