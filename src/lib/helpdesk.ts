import { DEFAULT_ACCOMMODATION_CONFIG } from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { eventsData, type EventItem } from "@/data/events";
import { faqData } from "@/data/faq";
import { teamData } from "@/data/team";
import type { PageRoute } from "@/types/navigation";

export type HelpDeskAction =
  | { type: "page"; label: string; page: PageRoute }
  | { type: "event"; label: string; event: EventItem }
  | { type: "external"; label: string; href: string }
  | { type: "login"; label: string };

export interface HelpDeskAnswer {
  text: string;
  actions: HelpDeskAction[];
  refusalOrFallback: boolean;
}

interface KnowledgeChunk {
  id: string;
  title: string;
  topic:
    | "fee"
    | "deadlines"
    | "id_format"
    | "registration"
    | "accommodation"
    | "acknowledgements"
    | "proshows"
    | "event"
    | "club"
    | "faq"
    | "contacts";
  text: string;
  keywords: string[];
  action: HelpDeskAction;
}

const LOW_CONFIDENCE_MESSAGE =
  "I can’t verify that from official TRACES’27 information. Please contact the official organisers directly:";

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "what", "when", "where", "who",
  "whom", "which", "why", "how", "can", "could", "do", "does", "did", "to",
  "for", "of", "in", "on", "at", "by", "with", "about", "tell", "me", "please",
  "i", "my", "we", "our", "you", "your", "there", "any", "will", "be", "get",
  "need", "want", "know", "info", "details", "show", "give",
]);

function normalizeTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\u0B80-\u0BFF]+/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function looksLikePiiRequest(query: string): boolean {
  const q = query.toLowerCase();
  const hasSensitive =
    /\b(mobile|phone number|contact number|dob|date of birth|email|gender|sex|password|payment id|receipt|bank|account|ifsc)\b/.test(
      q
    );
  const asksAboutSomeone =
    /\b(participant|someone|friend|his|her|their|student|whose|lookup|find)\b/.test(q) ||
    /\b(tb|tg|tu|traces27[a-z]{2})\d{4}\b/i.test(q);
  const isRuleQuestion =
    /\b(format|prefix|mean|stand for|how does|what is registration id|recover|login)\b/.test(q) &&
    !/\d{4}/.test(q);
  return hasSensitive && asksAboutSomeone && !isRuleQuestion;
}

function buildChunks(): KnowledgeChunk[] {
  const students = teamData
    .filter((m) => m.group === "Students in Charge")
    .map((m) => m.name)
    .join(" & ");
  const faculty = teamData
    .filter((m) => m.group === "Faculty Coordinators")
    .map((m) => m.name)
    .join(" & ");

  const chunks: KnowledgeChunk[] = [
    {
      id: "core-fee",
      title: "Registration Fee & All-Access Pass",
      topic: "fee",
      text: `${BRAND.name} entry fee is a flat ${REGISTRATION_FEE_DISPLAY} per participant covering all ${eventsData.length} competitions across ${siteConfig.categories.length} cultural clusters (subject to schedule timing and event/club eligibility).`,
      keywords: ["fee", "price", "cost", "531", "rupees", "pay", "payment", "pass", "entry", "how much", "all events"],
      action: { type: "external", label: "Open Registration Form", href: siteConfig.urls.registration },
    },
    {
      id: "core-deadlines",
      title: "Registration Deadlines & Dates",
      topic: "deadlines",
      text: `${BRAND.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. The published registration deadline is ${siteConfig.registrationDeadline.display} (end of day IST). Register early via the official Google Form before closing.`,
      keywords: ["deadline", "last date", "close", "closing", "when", "date", "dates", "jan 15", "jan 23", "jan 24", "schedule"],
      action: { type: "page", label: "2-Day Schedule", page: "schedule" },
    },
    {
      id: "core-id-format",
      title: "Participant / Registration ID Format",
      topic: "id_format",
      text: `Confirmed ${BRAND.name} IDs use TB (Boy), TG (Girl), or TU (Prefer not to say) followed by 4 digits (e.g., TB5821), and Google Form IDs follow TRACES27... format. Log in using your Participant ID and Date of Birth (or registered 10-digit Mobile Number until DOB is collected in the form).`,
      keywords: ["id", "registration id", "participant id", "tb", "tg", "tu", "format", "login", "sign in", "dob", "phone", "mobile", "pass"],
      action: { type: "login", label: "Open Participant Login" },
    },
    {
      id: "core-registration",
      title: "How to Register",
      topic: "registration",
      text: `Click any Register / Assemble button to open the official ${BRAND.name} Google Form in a new tab (or scan the QR code in the Recruitment Terminal). Complete the form before ${siteConfig.registrationDeadline.display}, then log in to view your registered events and QR pass.`,
      keywords: ["register", "registration", "form", "sign up", "apply", "how to", "qr", "join", "google form"],
      action: { type: "external", label: "Register Now", href: siteConfig.urls.registration },
    },
    {
      id: "core-accommodation",
      title: "Accommodation & Outstation Stay",
      topic: "accommodation",
      text: `Accommodation Coordinator: ${DEFAULT_ACCOMMODATION_CONFIG.coordinatorName}. Official helpline & WhatsApp: ${DEFAULT_ACCOMMODATION_CONFIG.phoneDisplay}. Share your Full Name, College Name, confirmed Registration ID, and arrival/departure dates. Availability, fee, and check-in timings: to be announced by the coordinator.`,
      keywords: ["accommodation", "hostel", "stay", "room", "rooms", "outstation", "boarding", "hospitality", "nagasivanathan", "whatsapp"],
      action: { type: "page", label: "Team & Stay", page: "team" },
    },
    {
      id: "core-proshows",
      title: "Proshows, DJ / Concert & Valedictory",
      topic: "proshows",
      text: `Confirmed main-stage highlights from the official schedule: DJ / Concert on Day 1 (4:30 – 7:30 PM, Main Stage) and the grand Valedictory Ceremony on Day 2. Guest artist lineups await official organiser announcement.`,
      keywords: ["proshow", "proshows", "concert", "dj", "valedictory", "main stage", "evening", "guest", "artist"],
      action: { type: "page", label: "Highlights & Proshows", page: "about" },
    },
    {
      id: "core-acknowledgements",
      title: "Rulebooks & Acknowledgements",
      topic: "acknowledgements",
      text: `Every competition includes an official downloadable Rulebook PDF inside its Event Briefing card. Registered participants can log in to view their personal pass and event list; Music & Dance acknowledgements are verified using Registration ID + DOB/Mobile.`,
      keywords: ["rulebook", "pdf", "acknowledgement", "acknowledgements", "download", "certificate", "rules", "music", "dance"],
      action: { type: "page", label: "Browse All Competitions", page: "events" },
    },
    {
      id: "core-contacts",
      title: "Official Helpline & Organisers",
      topic: "contacts",
      text: `Official ${BRAND.name} helpline (${BRAND.college} · ${BRAND.association}): Phone ${siteConfig.contact.enquiryPhone.display}, Email ${siteConfig.contact.email}, Instagram ${siteConfig.contact.instagram.handle}. Student Coordinators: ${students}. Faculty Coordinators: ${faculty}.`,
      keywords: ["contact", "phone", "helpline", "call", "email", "mail", "instagram", "insta", "coordinator", "team", "address", "where", "madurai", "tce", "venue", "map"],
      action: { type: "page", label: "FAQs & Contact", page: "contact" },
    },
  ];

  // Club summaries
  const byClub = new Map<string, EventItem[]>();
  for (const ev of eventsData) {
    const club = ev.club ?? "Shristhi";
    const list = byClub.get(club) ?? [];
    list.push(ev);
    byClub.set(club, list);
  }
  for (const [club, list] of byClub.entries()) {
    chunks.push({
      id: `club-${club.toLowerCase().replace(/\s+/g, "-")}`,
      title: `${club} Club (${list.length} events)`,
      topic: "club",
      text: `${club} Club hosts ${list.length} competition${list.length === 1 ? "" : "s"} at ${BRAND.name}: ${list
        .map((e) => `${e.title} (Day ${e.day}${e.venue ? `, ${e.venue}` : ""})`)
        .join(", ")}.`,
      keywords: [club.toLowerCase(), "club", "clubs", ...list.map((e) => e.title.toLowerCase())],
      action: { type: "page", label: "Explore Clubs", page: "clubs" },
    });
  }

  // Individual events
  for (const ev of eventsData) {
    const modeLabel =
      ev.mode === "both"
        ? `Solo or Group (${ev.teamSize.min}–${ev.teamSize.max})`
        : ev.mode === "team"
          ? `Group (${ev.teamSize.min}–${ev.teamSize.max})`
          : "Solo";
    chunks.push({
      id: `event-${ev.slug}`,
      title: ev.title,
      topic: "event",
      text: `${ev.title} (${ev.club ?? "Shristhi"} Club): ${ev.tagline}. Schedule: Day ${ev.day}${
        ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""
      } at ${ev.venue ?? "TCE Campus"}. Format: ${modeLabel}. ${
        ev.rules.length > 0 ? `Key rules: ${ev.rules.slice(0, 2).join(" | ")}.` : ""
      }`,
      keywords: [
        ev.title.toLowerCase(),
        ev.slug.replace(/-/g, " "),
        (ev.club ?? "").toLowerCase(),
        (ev.venue ?? "").toLowerCase(),
        ev.categorySlug.replace(/-/g, " "),
      ].filter(Boolean),
      action: { type: "event", label: `${ev.title} Briefing`, event: ev },
    });
  }

  // FAQs
  for (const faq of faqData) {
    chunks.push({
      id: `faq-${faq.id}`,
      title: faq.question,
      topic: "faq",
      text: `${faq.question} ${faq.answer}`,
      keywords: [faq.category.toLowerCase()],
      action: { type: "page", label: "Official FAQ", page: "contact" },
    });
  }

  return chunks;
}

const CACHED_CHUNKS = buildChunks();

export function answerHelpDeskQuestion(rawQuery: string): HelpDeskAnswer {
  const query = rawQuery.trim();
  if (!query) {
    return {
      text: LOW_CONFIDENCE_MESSAGE,
      actions: [{ type: "page", label: "FAQs & Contact", page: "contact" }],
      refusalOrFallback: true,
    };
  }

  if (looksLikePiiRequest(query)) {
    return {
      text: "I cannot reveal participant personal details (mobile, email, DOB, payment, or bank info). To view your own pass securely, sign in with your Participant ID and Date of Birth / Mobile Number.",
      actions: [{ type: "login", label: "Open Participant Login" }],
      refusalOrFallback: false,
    };
  }

  const rawLower = query.toLowerCase();
  const tokens = normalizeTokens(query);
  if (tokens.length === 0) {
    return {
      text: LOW_CONFIDENCE_MESSAGE,
      actions: [{ type: "page", label: "FAQs & Contact", page: "contact" }],
      refusalOrFallback: true,
    };
  }

  const scored = CACHED_CHUNKS.map((chunk) => {
    const titleLower = chunk.title.toLowerCase();
    const textLower = chunk.text.toLowerCase();
    const keywordStr = chunk.keywords.join(" ").toLowerCase();
    const docTokens = new Set(normalizeTokens(`${chunk.title} ${chunk.text} ${keywordStr}`));

    let score = 0;
    if (rawLower.length >= 4 && titleLower.includes(rawLower)) score += 18;

    let matched = 0;
    for (const tok of tokens) {
      let ts = 0;
      if (titleLower.includes(tok)) ts += 6;
      if (keywordStr.includes(tok)) ts += 4.5;
      if (textLower.includes(tok)) ts += 2.2;
      else if (docTokens.has(tok)) ts += 1.5;
      if (ts > 0) {
        matched += 1;
        score += ts;
      }
    }

    const coverage = matched / tokens.length;
    if (tokens.length >= 3 && matched < 2) return { chunk, score: 0 };
    if (tokens.length >= 4 && coverage < 0.34) return { chunk, score: 0 };

    score += coverage * 5;
    if (chunk.topic !== "faq" && chunk.topic !== "event") score += 0.6;
    return { chunk, score };
  })
    .filter((entry) => entry.score > 2.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const best = scored[0];
  if (!best || best.score < 5.5) {
    return {
      text: LOW_CONFIDENCE_MESSAGE,
      actions: [{ type: "page", label: "Contact & Helpline", page: "contact" }],
      refusalOrFallback: true,
    };
  }

  const secondary =
    scored[1] && scored[1].score >= best.score * 0.72 && scored[1].chunk.id !== best.chunk.id
      ? scored[1].chunk
      : null;

  const actions: HelpDeskAction[] = [];
  const seenLabels = new Set<string>();
  for (const s of scored) {
    if (!seenLabels.has(s.chunk.action.label)) {
      seenLabels.add(s.chunk.action.label);
      actions.push(s.chunk.action);
    }
  }

  return {
    text: secondary
      ? `${best.chunk.text}\n\nRelated (${secondary.title}): ${secondary.text}`
      : best.chunk.text,
    actions,
    refusalOrFallback: false,
  };
}
