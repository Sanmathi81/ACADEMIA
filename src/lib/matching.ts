import "server-only";

import type { Hackathon, InternshipOpportunity, StudentProfile } from "@prisma/client";

import { prisma } from "@/lib/db";
import { detectTrack, getTrack, trackRelevance, type Track } from "@/lib/domain";
import { daysUntil, parseList, toList } from "@/lib/utils";

/**
 * The recommendation engine.
 *
 * Everything here is explainable: each match produces a score plus the reasons
 * behind it, because a student should never be told "trust me, this matches".
 */

export type HackathonMatchResult = {
  score: number;
  reason: string;
  skills: string[];
  preparation: string[];
  projectIdeas: string[];
};

function studentTrack(profile: StudentProfile): Track {
  return detectTrack({
    department: profile.department,
    degree: profile.degree,
    domain: profile.domain,
    dreamJob: profile.dreamJob,
    interests: parseList(profile.interests),
  });
}

const PROJECT_IDEAS: Record<string, string[]> = {
  ai: [
    "A retrieval-based study assistant over your own course notes",
    "A classifier that flags problems in a dataset a local club actually uses",
    "A small vision tool that reads something tedious (forms, labels, meters)",
  ],
  data: [
    "A public-data dashboard that answers one policy question",
    "A churn or dropout prediction with a clear 'so what' recommendation",
    "An automated report generator for a campus club's numbers",
  ],
  web: [
    "A workflow tool for a campus club that replaces a spreadsheet",
    "A booking or queue system with real notifications",
    "An accessibility checker for department websites",
  ],
  mobile: [
    "An offline-first field data collection app",
    "A habit or study tracker with local reminders",
    "A campus navigation app with accessibility routes",
  ],
  cyber: [
    "A phishing awareness simulator with reporting",
    "A dependency-risk dashboard for small projects",
    "A privacy audit tool for browser extensions",
  ],
  biotech: [
    "A sequence or expression analysis pipeline with a readable report",
    "A lab inventory and protocol tracker",
    "A public-health screening dashboard for a district",
  ],
  health: [
    "A triage checklist app for low-resource clinics",
    "A medication adherence reminder with caregiver view",
    "An appointment no-show predictor with an intervention plan",
  ],
  core: [
    "A low-cost sensor kit with a live dashboard",
    "A predictive maintenance prototype for a campus machine",
    "An energy-usage monitor for a hostel block",
  ],
  business: [
    "A market-sizing study for a local small business",
    "A pricing experiment with measurable outcomes",
    "A fintech onboarding flow for first-time users",
  ],
  design: [
    "A usability overhaul of one campus service",
    "A design system starter for student projects",
    "An accessible mobile flow for a public service",
  ],
  general: [
    "A small tool that fixes a problem you personally have",
    "An automation for a repetitive campus task",
    "A data-backed explainer on a local issue",
  ],
};

const PREPARATION_BY_CATEGORY: Record<string, string[]> = {
  ai: [
    "Refresh Python, pandas and one model library",
    "Prepare a small, working baseline before the event",
    "Rehearse a 2-minute problem statement and demo",
  ],
  data: [
    "Practise cleaning a messy dataset end to end",
    "Have a reusable notebook template ready",
    "Prepare one chart that tells the whole story",
  ],
  web: [
    "Have a starter repo with auth and database wired",
    "Practise deploying in under 10 minutes",
    "Prepare a component library you can reuse",
  ],
};

export function matchHackathon(
  profile: StudentProfile,
  hackathon: Hackathon,
  studentSkills: string[],
): HackathonMatchResult {
  const track = studentTrack(profile);
  const themes = parseList(hackathon.themes);
  const haystack = [hackathon.title, hackathon.description, themes.join(" ")].join(" ");

  let score = 20;
  const reasons: string[] = [];

  const relevance = trackRelevance(track, haystack);
  if (relevance > 0) {
    score += Math.min(40, relevance);
    reasons.push(`its themes overlap with your ${track.label} track`);
  }

  const skillOverlap = studentSkills.filter((skill) =>
    haystack.toLowerCase().includes(skill.toLowerCase()),
  );
  if (skillOverlap.length > 0) {
    score += Math.min(20, skillOverlap.length * 7);
    reasons.push(`you already list ${skillOverlap.slice(0, 3).join(", ")}`);
  }

  if (hackathon.beginnerFriendly) {
    score += profile.skillLevel === "beginner" ? 12 : 4;
    reasons.push("it is beginner friendly");
  }

  const deadlineDays = daysUntil(hackathon.registrationDeadline ?? hackathon.submissionDeadline);
  if (deadlineDays !== null) {
    if (deadlineDays < 0) {
      score -= 25;
      reasons.push("the deadline has already passed");
    } else if (deadlineDays <= 21) {
      score += 10;
      reasons.push(`registration closes in ${deadlineDays} day${deadlineDays === 1 ? "" : "s"}`);
    } else {
      score += 4;
    }
  }

  if (hackathon.mode.toLowerCase().includes("online")) score += 4;

  const finalScore = Math.max(0, Math.min(100, score));
  const trackIdeas = PROJECT_IDEAS[track.id] ?? PROJECT_IDEAS.general;
  const requiredSkills = [...new Set([...track.coreSkills.slice(0, 4), ...themes.slice(0, 2)])];
  const preparation = [
    ...(PREPARATION_BY_CATEGORY[track.id] ?? [
      "Write your problem statement in one sentence",
      "Prepare a working baseline before the event",
      "Rehearse a 2-minute demo",
    ]),
    "Read the official rules and submission checklist on the source page",
  ];

  return {
    score: finalScore,
    reason:
      reasons.length > 0
        ? `Matched because ${reasons.join(", ")}.`
        : "A general technology challenge that can still fit your goals — check the official page before committing.",
    skills: requiredSkills,
    preparation,
    projectIdeas: trackIdeas,
  };
}

export type InternshipMatchResult = {
  score: number;
  reason: string;
  gapSkills: string[];
};

export function matchInternship(
  profile: StudentProfile,
  opportunity: InternshipOpportunity,
  studentSkillNames: string[],
): InternshipMatchResult {
  const track = studentTrack(profile);
  const required = parseList(opportunity.skills);
  const haystack = [opportunity.role, opportunity.description, opportunity.domain, required.join(" ")].join(" ");

  let score = 20;
  const reasons: string[] = [];

  const relevance = trackRelevance(track, haystack);
  if (relevance > 0) {
    score += Math.min(35, relevance);
    reasons.push(`the role sits in your ${track.label} area`);
  }

  const owned = studentSkillNames.filter((skill) =>
    haystack.toLowerCase().includes(skill.toLowerCase()),
  );
  if (owned.length > 0) {
    score += Math.min(25, owned.length * 8);
    reasons.push(`your ${owned.slice(0, 3).join(", ")} skills are asked for`);
  }

  const gapSkills = required.filter(
    (skill) => !studentSkillNames.some((name) => name.toLowerCase() === skill.toLowerCase()),
  );

  const mode = opportunity.workMode.toLowerCase();
  const locationMatches =
    Boolean(profile.location) &&
    opportunity.location.toLowerCase().includes(profile.location.toLowerCase());

  if (profile.workMode !== "any" && mode.includes(profile.workMode)) {
    score += 8;
    reasons.push(`it is ${opportunity.workMode}, as you prefer`);
  } else if (profile.workMode === "remote" && mode.includes("on-site")) {
    // Honest ranking: an on-site role far from the student is a weaker match.
    score -= locationMatches ? 0 : 12;
  }

  if (locationMatches) {
    score += 6;
    reasons.push(`the location (${opportunity.location}) is near you`);
  } else if (mode.includes("on-site") && !opportunity.workMode.toLowerCase().includes("remote")) {
    score -= 6;
  }

  const deadlineDays = daysUntil(opportunity.applicationDeadline);
  if (deadlineDays !== null) {
    if (deadlineDays < 0) score -= 25;
    else if (deadlineDays <= 14) {
      score += 8;
      reasons.push(`applications close in ${deadlineDays} day${deadlineDays === 1 ? "" : "s"}`);
    }
  }

  if (opportunity.stipend) score += 4;

  return {
    score: Math.max(0, Math.min(100, score)),
    reason:
      reasons.length > 0
        ? `Matched because ${reasons.join(", ")}.`
        : "A broader opportunity worth reviewing — confirm the eligibility on the original posting.",
    gapSkills: gapSkills.slice(0, 6),
  };
}

/** Recomputes and stores hackathon recommendations for one student. */
export async function refreshHackathonMatches(profile: StudentProfile): Promise<number> {
  const [hackathons, skills] = await Promise.all([
    prisma.hackathon.findMany({
      orderBy: [{ registrationDeadline: "asc" }, { fetchedAt: "desc" }],
      take: 60,
    }),
    prisma.skill.findMany({ where: { profileId: profile.id }, select: { name: true } }),
  ]);

  const skillNames = skills.map((skill) => skill.name);

  const results = hackathons
    .map((hackathon) => ({ hackathon, match: matchHackathon(profile, hackathon, skillNames) }))
    .filter((entry) => (daysUntil(entry.hackathon.registrationDeadline ?? entry.hackathon.submissionDeadline) ?? 1) >= 0)
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 24);

  for (const { hackathon, match } of results) {
    await prisma.hackathonMatch.upsert({
      where: { profileId_hackathonId: { profileId: profile.id, hackathonId: hackathon.id } },
      create: {
        profileId: profile.id,
        hackathonId: hackathon.id,
        score: match.score,
        reason: match.reason,
        skills: toList(match.skills),
        preparation: toList(match.preparation),
        projectIdeas: toList(match.projectIdeas),
      },
      update: {
        score: match.score,
        reason: match.reason,
        skills: toList(match.skills),
        preparation: toList(match.preparation),
        projectIdeas: toList(match.projectIdeas),
      },
    });
  }

  return results.length;
}

/** Recomputes and stores internship recommendations for one student. */
export async function refreshInternshipMatches(profile: StudentProfile): Promise<number> {
  const [opportunities, skills] = await Promise.all([
    prisma.internshipOpportunity.findMany({ orderBy: { fetchedAt: "desc" }, take: 80 }),
    prisma.skill.findMany({ where: { profileId: profile.id }, select: { name: true } }),
  ]);

  const skillNames = skills.map((skill) => skill.name);

  const results = opportunities
    .map((opportunity) => ({ opportunity, match: matchInternship(profile, opportunity, skillNames) }))
    .filter((entry) => (daysUntil(entry.opportunity.applicationDeadline) ?? 1) >= 0)
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 30);

  for (const { opportunity, match } of results) {
    await prisma.internshipMatch.upsert({
      where: {
        profileId_opportunityId: { profileId: profile.id, opportunityId: opportunity.id },
      },
      create: {
        profileId: profile.id,
        opportunityId: opportunity.id,
        score: match.score,
        reason: match.reason,
        gapSkills: toList(match.gapSkills),
      },
      update: { score: match.score, reason: match.reason, gapSkills: toList(match.gapSkills) },
    });
  }

  return results.length;
}

export { studentTrack, getTrack };
