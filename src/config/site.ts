import { BRAND } from "./brand";
import { buildFeeShortLine, REGISTRATION_FEE, REGISTRATION_FEE_DISPLAY } from "./pricing";

export interface CategoryConfig {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  crystalColor: string;
  crystalLabel: string;
  iconName: "music" | "drama" | "palette" | "book-open" | "star";
  tagline: string;
  sectorCode: string;
}

export const GOOGLE_FORM_REGISTRATION_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfSq1-tYYFHVmhYzWg9DXYl5g2XT85Ll4_WRp80V7F9pz_ZgQ/viewform?usp=dialog";
export const QR_REGISTRATION_URL = "https://goi.to/8jfcm75d";

export const siteConfig = {
  name: BRAND.name,
  shortName: BRAND.shortName,
  orgName: BRAND.org,
  descriptor: "A National Level Cultural Fest",
  subtitle: "Two-Day Intercollegiate Cultural Festival",
  tagline: "Celebrate Culture, Create Memories",
  presentedBy: BRAND.association,
  college: BRAND.college,
  collegeShort: BRAND.collegeShort,
  since: 1957,
  motto: "where quality and ethics matter",
  timezone: "Asia/Kolkata",
  dates: {
    day1: "2027-01-23",
    day2: "2027-01-24",
    startIso: "2027-01-23T08:30:00+05:30",
    endIso: "2027-01-24T20:00:00+05:30",
    display: "23 & 24 January 2027",
    displayShort: "23 & 24 JAN 2027",
  },
  venue: "TCE, Madurai",
  venueFull: "Thiagarajar College of Engineering, Madurai, Tamil Nadu",
  registrationFee: {
    amountInr: REGISTRATION_FEE,
    display: REGISTRATION_FEE_DISPLAY,
    note: buildFeeShortLine(false),
  },
  registrationDeadline: {
    iso: "2027-01-15T23:59:59+05:30",
    display: "JAN 15, 2027",
  },
  faqPolicies: {
    openAcrossIndia: {
      verified: false,
      statement: "open to college students across India",
    },
    collegeIdRequired: {
      verified: false,
      statement: "Valid college ID cards must be carried for check-in and participation.",
    },
    checkInTimePlace: {
      verified: false,
      time: "08:30 AM",
      place: "the College Entrance",
    },
  },
  urls: {
    site: "http://localhost:5173",
    portalUrl: "http://localhost:3000/login",
    registration: GOOGLE_FORM_REGISTRATION_URL,
    qrRegistration: QR_REGISTRATION_URL,
  },
  logos: {
    tce: "/brand/tce-logo.png",
    shristhi: "/brand/shrishti-logo.png",
    traces: "/brand/traces-logo.png",
    tracesTriangle: "/brand/traces-triangle.png",
    tr: "/brand/tr.png",
    ces: "/brand/ces.png",
    logoBg: "/brand/traces-logo-bg.gif",
    heroBg: "/brand/background.jpg",
    sec2Bg: "/brand/sbg.jpg",
    mountainFg: "/brand/mountain.png",
    stoneFg: "/brand/stone.png",
    relics: {
      crystal: "/brand/relics/crystal.png",
      tablet: "/brand/relics/tablet.png",
      compass: "/brand/relics/compass.png",
      scroll: "/brand/relics/scroll.png",
      key: "/brand/relics/key.png",
      medallion: "/brand/relics/medallion.png",
    },
  },
  contact: {
    instagram: {
      handle: "@tracescultural",
      url: "https://www.instagram.com/tracescultural",
    },
    email: "tracescultural@gmail.com",
    enquiryPhone: {
      display: "+91 90032 14100",
      e164: "+919003214100",
      tel: "tel:+919003214100",
      label: "Enquiries",
    },
  },
  categories: [
    {
      id: "music-dance",
      slug: "music-and-dance",
      name: "Music & Dance",
      shortName: "Music & Dance",
      crystalColor: "#C91C31",
      crystalLabel: "Crimson Core",
      sectorCode: "SEC-01",
      iconName: "music",
      tagline: "Rhythm, vocals, classical & contemporary stage energy",
    },
    {
      id: "theatre-stage",
      slug: "theatre-and-stage",
      name: "Theatre & Stage Performances",
      shortName: "Theatre & Stage",
      crystalColor: "#D6A84F",
      crystalLabel: "Solar Gold",
      sectorCode: "SEC-02",
      iconName: "drama",
      tagline: "Drama, mime, street play & spotlight storytelling",
    },
    {
      id: "fine-arts",
      slug: "fine-arts",
      name: "Fine Arts",
      shortName: "Fine Arts",
      crystalColor: "#38BDF8",
      crystalLabel: "Arc Blue",
      sectorCode: "SEC-03",
      iconName: "palette",
      tagline: "Brushwork, sketching, craft & visual expression",
    },
    {
      id: "literary",
      slug: "literary-competitions",
      name: "Literary Competitions",
      shortName: "Literary",
      crystalColor: "#2DD4BF",
      crystalLabel: "Quantum Teal",
      sectorCode: "SEC-04",
      iconName: "book-open",
      tagline: "Debate, creative writing, poetry & wordcraft",
    },
    {
      id: "other",
      slug: "other-competitions",
      name: "Other Competitions",
      shortName: "Other Events",
      crystalColor: "#8B5CF6",
      crystalLabel: "Cosmic Violet",
      sectorCode: "SEC-05",
      iconName: "star",
      tagline: "Quizzes, pop-culture recall & signature surprises",
    },
  ] satisfies CategoryConfig[],
  sdgs: [
    {
      number: 4,
      title: "Quality Education",
      color: "#C91C31",
      statement: "Celebrating student creativity, arts education, and peer learning across campuses.",
    },
    {
      number: 5,
      title: "Gender Equality",
      color: "#D6A84F",
      statement: "Ensuring inclusive stages, equal representation, and safe participation for all.",
    },
    {
      number: 8,
      title: "Decent Work and Economic Growth",
      color: "#38BDF8",
      statement: "Nurturing creative leadership, event management, and cultural entrepreneurship.",
    },
  ],
} as const;

export function isRegistrationClosed(now: Date = new Date()): boolean {
  return now.getTime() > new Date(siteConfig.registrationDeadline.iso).getTime();
}
