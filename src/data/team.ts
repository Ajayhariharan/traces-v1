export interface OrganiserMember {
  id: string;
  name: string;
  role: string;
  group?: "Principal" | "Deans" | "Faculty Coordinators" | "Students in Charge";
  department?: string;
  photoUrl?: string;
  phone?: string;
  instagramHandle?: string;
}

export const CLUB_NAMES = [
  "Dance",
  "Drama",
  "English",
  "Fine Arts",
  "Music",
  "Photons",
  "Quizzard",
  "Tamil",
  "Visual Arts",
] as const;

export type ClubName = (typeof CLUB_NAMES)[number];

export interface ClubRepresentative {
  id: number;
  club: string;
  name: string;
  designation: string;
  photoUrl: string | null;
  displayOrder: number;
  active: boolean;
}

export const DEFAULT_CLUB_REPRESENTATIVES: ClubRepresentative[] = CLUB_NAMES.map(
  (club, idx) => ({
    id: idx + 1,
    club,
    name: "To be announced",
    designation: `${club} Club Representative`,
    photoUrl: null,
    displayOrder: idx + 1,
    active: true,
  })
);

export const teamData: OrganiserMember[] = [
  {
    id: "principal",
    name: "Dr. L. Ashok Kumar",
    role: "Principal",
    group: "Principal",
    photoUrl: "/coordinators/principal.jpg",
  },
  {
    id: "dean",
    name: "Dr. G. Kumaraguruparan",
    role: "Dean",
    group: "Deans",
    photoUrl: "/coordinators/dean-kumaraguruparan.jpg",
  },
  {
    id: "associate-dean",
    name: "Dr. S. Prasanna",
    role: "Associate Dean",
    group: "Deans",
    photoUrl: "/coordinators/associate-dean-prasanna.jpg",
  },
  {
    id: "faculty-pm-devie",
    name: "Dr. P. M. Devie",
    role: "Faculty Coordinator",
    group: "Faculty Coordinators",
    photoUrl: "/coordinators/pm-devie.jpg",
  },
  {
    id: "faculty-c-vignesh",
    name: "Dr. C. Vignesh",
    role: "Faculty Coordinator",
    group: "Faculty Coordinators",
    photoUrl: "/coordinators/c-vignesh.jpg",
  },
  {
    id: "student-nagasivanathan",
    name: "Nagasivanathan S N",
    role: "Student Coordinator", // TODO(owner): confirm exact spelling & designation
    group: "Students in Charge",
    photoUrl: "/coordinators/nagasivanathan-sn.jpg",
  },
  {
    id: "student-jishnu-dev",
    name: "Jishnu Dev U K",
    role: "Student Coordinator", // TODO(owner): confirm exact spelling & designation
    group: "Students in Charge",
    photoUrl: "/coordinators/jishnu-dev-uk.jpg",
  },
  {
    id: "student-prajin",
    name: "Prajin S",
    role: "Student Coordinator",
    group: "Students in Charge",
    photoUrl: "/coordinators/prajin-s.webp",
  },
  {
    id: "student-anushree-mohanram",
    name: "Anushree Mohanram",
    role: "Student Coordinator",
    group: "Students in Charge",
    photoUrl: "/coordinators/anushree-mohanram.jpg",
  },
];
