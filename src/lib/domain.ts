/**
 * Domain knowledge that powers matching (hackathons, internships, quizzes) and
 * roadmap selection. Kept in one place so the rules are easy to audit and tune.
 */

export type TrackId =
  | "ai"
  | "data"
  | "web"
  | "mobile"
  | "cyber"
  | "biotech"
  | "health"
  | "core"
  | "business"
  | "design"
  | "general";

export type Track = {
  id: TrackId;
  label: string;
  /** Words in a student's department/degree/domain that select this track. */
  studentKeywords: string[];
  /** Words in an opportunity's title/themes/role that make it a match. */
  opportunityKeywords: string[];
  coreSkills: string[];
};

export const TRACKS: Track[] = [
  {
    id: "ai",
    label: "AI & Machine Learning",
    studentKeywords: ["ai", "artificial intelligence", "machine learning", "ml", "deep learning", "data science", "ds"],
    opportunityKeywords: ["ai", "ml", "machine learning", "deep learning", "genai", "generative", "llm", "computer vision", "nlp", "agent"],
    coreSkills: ["Python", "Mathematics", "Data Analysis", "Machine Learning", "Deep Learning", "Generative AI"],
  },
  {
    id: "data",
    label: "Data & Analytics",
    studentKeywords: ["data", "statistics", "analytics", "business analytics"],
    opportunityKeywords: ["data", "analytics", "statistics", "bi", "sql", "visualization", "insights"],
    coreSkills: ["Python", "SQL", "Statistics", "Data Visualisation", "Storytelling"],
  },
  {
    id: "web",
    label: "Web & Full Stack",
    studentKeywords: ["computer science", "cse", "it", "information technology", "software", "web", "full stack"],
    opportunityKeywords: ["web", "full stack", "frontend", "backend", "react", "node", "javascript", "typescript", "api", "software"],
    coreSkills: ["HTML/CSS", "JavaScript", "React", "Node.js", "Databases", "Deployment"],
  },
  {
    id: "mobile",
    label: "Mobile Development",
    studentKeywords: ["mobile", "android", "ios", "app development"],
    opportunityKeywords: ["mobile", "android", "ios", "flutter", "react native", "app"],
    coreSkills: ["Dart/Flutter or Kotlin", "State Management", "APIs", "App Store Release"],
  },
  {
    id: "cyber",
    label: "Cybersecurity",
    studentKeywords: ["cyber", "security", "information security", "forensics"],
    opportunityKeywords: ["security", "cyber", "pentest", "ctf", "vulnerability", "privacy", "blockchain", "cryptography"],
    coreSkills: ["Networking", "Linux", "Web Security", "Cryptography", "Threat Modelling"],
  },
  {
    id: "biotech",
    label: "Biotechnology & Life Sciences",
    studentKeywords: ["biotech", "biology", "microbiology", "genetics", "biochemistry", "life science", "botany", "zoology"],
    opportunityKeywords: ["biotech", "biology", "genetics", "life science", "health", "bio", "agriculture", "sustainability", "lab"],
    coreSkills: ["Lab Techniques", "Bioinformatics", "Data Handling", "Scientific Writing"],
  },
  {
    id: "health",
    label: "Healthcare & MedTech",
    studentKeywords: ["medicine", "medical", "nursing", "pharmacy", "public health", "healthcare"],
    opportunityKeywords: ["health", "healthcare", "medtech", "clinical", "patient", "diagnostics", "mental health", "accessibility"],
    coreSkills: ["Clinical Context", "Health Data", "Evidence Review", "Patient Empathy"],
  },
  {
    id: "core",
    label: "Core Engineering",
    studentKeywords: ["mechanical", "civil", "electrical", "electronics", "ece", "eee", "chemical", "aerospace", "automobile"],
    opportunityKeywords: ["iot", "hardware", "embedded", "robotics", "automation", "energy", "sustainability", "smart city", "manufacturing"],
    coreSkills: ["CAD/Simulation", "Embedded Systems", "Systems Thinking", "Prototyping"],
  },
  {
    id: "business",
    label: "Business & Product",
    studentKeywords: ["commerce", "business", "management", "mba", "bcom", "economics", "finance", "marketing"],
    opportunityKeywords: ["business", "product", "fintech", "marketing", "startup", "case study", "finance", "entrepreneur"],
    coreSkills: ["Market Research", "Product Thinking", "Communication", "Analytics"],
  },
  {
    id: "design",
    label: "Design & UX",
    studentKeywords: ["design", "ux", "ui", "visual", "architecture"],
    opportunityKeywords: ["design", "ux", "ui", "accessibility", "user experience", "branding"],
    coreSkills: ["Design Thinking", "Figma", "Prototyping", "User Research"],
  },
  {
    id: "general",
    label: "General Technology",
    studentKeywords: [],
    opportunityKeywords: [],
    coreSkills: ["Problem Solving", "Programming Basics", "Communication", "Teamwork"],
  },
];

const trackById = new Map(TRACKS.map((track) => [track.id, track]));

export function getTrack(id: string): Track {
  return trackById.get(id as TrackId) ?? trackById.get("general")!;
}

/** Picks the best track for a student from free-text profile fields. */
export function detectTrack(input: {
  department?: string | null;
  degree?: string | null;
  domain?: string | null;
  dreamJob?: string | null;
  interests?: string[] | null;
}): Track {
  const haystack = [
    input.department,
    input.degree,
    input.domain,
    input.dreamJob,
    ...(input.interests ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (!haystack) return getTrack("general");

  let best: { track: Track; score: number } = { track: getTrack("general"), score: 0 };

  for (const track of TRACKS) {
    let score = 0;
    for (const keyword of track.studentKeywords) {
      if (haystack.includes(keyword)) score += keyword.length;
    }
    if (score > best.score) best = { track, score };
  }

  return best.track;
}

/** Weighted keyword overlap between free text and a track's opportunity words. */
export function trackRelevance(track: Track, text: string): number {
  const haystack = text.toLowerCase();
  let score = 0;
  for (const keyword of track.opportunityKeywords) {
    if (haystack.includes(keyword)) score += 10;
  }
  return score;
}
