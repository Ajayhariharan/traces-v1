import type { ClubName } from "@/data/team";

export interface RealmVisualConfig {
  id: string;
  /** Exact Shrishti Club name matching eventsData[].club */
  clubName: ClubName;
  realmName: string;
  subtitle: string;
  runeGlyph: string;
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  ambientTint: string;
  /** Artwork path relative to BASE_URL (null for central Midgard SVG sanctuary) */
  imagePath: string | null;
  /** Percentage position along the vertical Yggdrasil world canvas (0..100) */
  xPercent: number;
  yPercent: number;
  /** Side on desktop where the revealed competition list unfolds */
  revealSide: "left" | "right";
  /** Organic branch connection SVG path in 1440 x 5400 viewBox */
  branchPath: string;
  /** Float animation duration & phase offset */
  floatDurationSec: number;
  floatDelaySec: number;
  /** Atmospheric flavor label */
  atmosphereLabel: string;
}

export const YGGDRASIL_REALMS: RealmVisualConfig[] = [
  {
    id: "asgard",
    clubName: "Dance",
    realmName: "ASGARD",
    subtitle: "Dance Club",
    runeGlyph: "ᚫ",
    primaryColor: "#FFD166",
    secondaryColor: "#FFB347",
    glowRgba: "rgba(255, 209, 102, 0.34)",
    ambientTint: "rgba(255, 209, 102, 0.10)",
    imagePath: "assets/yggdrasil/realms/asgard.jpg",
    xPercent: 52,
    yPercent: 9,
    revealSide: "right",
    branchPath: "M 720 820 C 710 700, 745 590, 748 486",
    floatDurationSec: 6.4,
    floatDelaySec: 0,
    atmosphereLabel: "Classical, folk & contemporary choreography",
  },
  {
    id: "alfheim",
    clubName: "Fine Arts",
    realmName: "ALFHEIM",
    subtitle: "Fine Arts Club",
    runeGlyph: "ᛇ",
    primaryColor: "#C084FC",
    secondaryColor: "#F472B6",
    glowRgba: "rgba(192, 132, 252, 0.34)",
    ambientTint: "rgba(232, 121, 249, 0.10)",
    imagePath: "assets/yggdrasil/realms/helheim.jpg",
    xPercent: 24,
    yPercent: 20,
    revealSide: "right",
    branchPath: "M 712 1340 C 610 1240, 470 1190, 346 1080",
    floatDurationSec: 7.2,
    floatDelaySec: -1.4,
    atmosphereLabel: "Face painting, wall art & paper couture",
  },
  {
    id: "muspelheim",
    clubName: "Drama",
    realmName: "MUSPELHEIM",
    subtitle: "Drama Club",
    runeGlyph: "ᚲ",
    primaryColor: "#FF682E",
    secondaryColor: "#DC2626",
    glowRgba: "rgba(255, 104, 46, 0.34)",
    ambientTint: "rgba(255, 104, 46, 0.10)",
    imagePath: "assets/yggdrasil/realms/muspelheim.jpg",
    xPercent: 76,
    yPercent: 30,
    revealSide: "left",
    branchPath: "M 728 1840 C 835 1765, 965 1715, 1094 1620",
    floatDurationSec: 5.8,
    floatDelaySec: -2.2,
    atmosphereLabel: "Monoact, street play & non-verbal mime",
  },
  {
    id: "vanaheim",
    clubName: "English",
    realmName: "VANAHEIM",
    subtitle: "English Club",
    runeGlyph: "ᚹ",
    primaryColor: "#34D399",
    secondaryColor: "#A7F3D0",
    glowRgba: "rgba(52, 211, 153, 0.34)",
    ambientTint: "rgba(50, 230, 161, 0.09)",
    imagePath: "assets/yggdrasil/realms/vanaheim.jpg",
    xPercent: 25,
    yPercent: 40,
    revealSide: "right",
    branchPath: "M 708 2320 C 600 2270, 480 2230, 360 2160",
    floatDurationSec: 7.6,
    floatDelaySec: -3.1,
    atmosphereLabel: "Timed wordplay, puzzles & relay rounds",
  },
  {
    id: "midgard",
    clubName: "Music",
    realmName: "MIDGARD",
    subtitle: "Music Club",
    runeGlyph: "ᛉ",
    primaryColor: "#00CFFF",
    secondaryColor: "#FFD166",
    glowRgba: "rgba(0, 207, 255, 0.32)",
    ambientTint: "rgba(0, 207, 255, 0.09)",
    imagePath: "assets/yggdrasil/realms/music-club-logo.jpg",
    xPercent: 50,
    yPercent: 51,
    revealSide: "right",
    branchPath: "M 720 2960 L 720 2754",
    floatDurationSec: 8.2,
    floatDelaySec: -0.6,
    atmosphereLabel: "Solo vocals & harmony ensembles",
  },
  {
    id: "niflheim",
    clubName: "Photons",
    realmName: "NIFLHEIM",
    subtitle: "Photons Club",
    runeGlyph: "ᚾ",
    primaryColor: "#8BE9FF",
    secondaryColor: "#38BDF8",
    glowRgba: "rgba(139, 233, 255, 0.34)",
    ambientTint: "rgba(139, 233, 255, 0.09)",
    imagePath: "assets/yggdrasil/realms/niflheim.jpg",
    xPercent: 75,
    yPercent: 61,
    revealSide: "left",
    branchPath: "M 732 3180 C 835 3220, 955 3255, 1080 3294",
    floatDurationSec: 6.9,
    floatDelaySec: -1.9,
    atmosphereLabel: "Visual storytelling & short-reel framing",
  },
  {
    id: "jotunheim",
    clubName: "Quizzard",
    realmName: "JOTUNHEIM",
    subtitle: "Quizzard Club",
    runeGlyph: "ᛃ",
    primaryColor: "#60A5FA",
    secondaryColor: "#93C5FD",
    glowRgba: "rgba(96, 165, 250, 0.34)",
    ambientTint: "rgba(96, 165, 250, 0.10)",
    imagePath: "assets/yggdrasil/realms/quizzard-club-logo.jpg",
    xPercent: 25,
    yPercent: 71,
    revealSide: "right",
    branchPath: "M 708 3680 C 600 3740, 480 3785, 360 3834",
    floatDurationSec: 7.4,
    floatDelaySec: -0.9,
    atmosphereLabel: "Lateral trivia, logic & connect quizzes",
  },
  {
    id: "svartalfheim",
    clubName: "Tamil",
    realmName: "SVARTALFHEIM",
    subtitle: "Tamil Club",
    runeGlyph: "ᛋ",
    primaryColor: "#F59E0B",
    secondaryColor: "#D97706",
    glowRgba: "rgba(245, 158, 11, 0.34)",
    ambientTint: "rgba(245, 158, 11, 0.09)",
    imagePath: "assets/yggdrasil/realms/svartalfheim.jpg",
    xPercent: 74,
    yPercent: 81,
    revealSide: "left",
    branchPath: "M 734 4160 C 835 4240, 945 4305, 1066 4374",
    floatDurationSec: 6.2,
    floatDelaySec: -2.6,
    atmosphereLabel: "தமிழ் சொற்போர், கவிப்போமா & மரபு விளையாட்டு",
  },
  {
    id: "helheim",
    clubName: "Visual Arts",
    realmName: "HELHEIM",
    subtitle: "Visual Arts Club",
    runeGlyph: "ᚺ",
    primaryColor: "#E879F9",
    secondaryColor: "#A855F7",
    glowRgba: "rgba(232, 121, 249, 0.34)",
    ambientTint: "rgba(168, 85, 247, 0.10)",
    imagePath: "assets/yggdrasil/realms/visual-arts-logo.jpg",
    xPercent: 48,
    yPercent: 92,
    revealSide: "right",
    branchPath: "M 712 4620 C 708 4750, 696 4860, 691 4968",
    floatDurationSec: 7.8,
    floatDelaySec: -1.1,
    atmosphereLabel: "Mirror art, symmetry & cinematic narratives",
  },
];

export const FALLBACK_REALM: RealmVisualConfig = {
  id: "realm-fallback",
  clubName: "Music",
  realmName: "MIDGARD",
  subtitle: "Club Realm",
  runeGlyph: "ᛟ",
  primaryColor: "#8BE9FF",
  secondaryColor: "#FFD166",
  glowRgba: "rgba(139, 233, 255, 0.28)",
  ambientTint: "rgba(96, 37, 165, 0.08)",
  imagePath: null,
  xPercent: 50,
  yPercent: 51,
  revealSide: "right",
  branchPath: "",
  floatDurationSec: 7,
  floatDelaySec: 0,
  atmosphereLabel: "Shrishti Club Realm",
};

export function getRealmByClub(club?: string | null): RealmVisualConfig {
  if (!club) return FALLBACK_REALM;
  const target = club.trim().toLowerCase();
  return (
    YGGDRASIL_REALMS.find((r) => r.clubName.toLowerCase() === target) ?? FALLBACK_REALM
  );
}
