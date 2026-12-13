import "server-only";

import type { StudentProfile } from "@prisma/client";

import { prisma } from "@/lib/db";
import { detectTrack } from "@/lib/domain";
import { clamp, daysUntil } from "@/lib/utils";

/**
 * Job readiness.
 *
 * The score is a coaching signal, not a prediction. Nothing here claims a
 * student will be hired — it only shows which gaps are worth closing next.
 */

export type ReadinessArea = {
  key: string;
  label: string;
  score: number;
  weight: number;
  detail: string;
};

export type ReadinessReport = {
  overall: number;
  band: string;
  disclaimer: string;
  areas: ReadinessArea[];
  possessed: { name: string; level: number }[];
  improve: { name: string; level: number; target: number }[];
  nextActions: string[];
};

const ROLE_SKILLS: { match: string[]; skills: string[] }[] = [
  {
    match: ["ai", "machine learning", "ml engineer", "data scientist", "deep learning"],
    skills: ["Python", "Mathematics", "Data Analysis", "Machine Learning", "Deep Learning", "SQL", "Git"],
  },
  {
    match: ["data analyst", "business analyst", "analytics"],
    skills: ["SQL", "Python", "Statistics", "Data Visualisation", "Excel", "Communication"],
  },
  {
    match: ["frontend", "react", "ui developer"],
    skills: ["HTML/CSS", "JavaScript", "React", "TypeScript", "Git", "Accessibility"],
  },
  {
    match: ["backend", "node", "api"],
    skills: ["Node.js", "Databases", "REST APIs", "Authentication", "Testing", "Git"],
  },
  {
    match: ["full stack", "fullstack", "software engineer", "sde", "developer"],
    skills: ["JavaScript", "React", "Node.js", "Databases", "System Design", "Git", "Testing"],
  },
  {
    match: ["cyber", "security"],
    skills: ["Networking", "Linux", "Web Security", "Cryptography", "Scripting"],
  },
  {
    match: ["mobile", "android", "ios", "flutter"],
    skills: ["Dart/Kotlin", "State Management", "APIs", "Git", "App Release"],
  },
  {
    match: ["design", "ux", "product designer"],
    skills: ["Design Thinking", "Figma", "User Research", "Prototyping", "Accessibility"],
  },
  {
    match: ["product manager", "business", "marketing", "consult"],
    skills: ["Market Research", "SQL", "Communication", "Analytics", "Presentation"],
  },
];

export function requiredSkillsForRole(role: string): string[] {
  const haystack = role.toLowerCase();
  const hit = ROLE_SKILLS.find((entry) => entry.match.some((word) => haystack.includes(word)));
  return hit?.skills ?? ["Problem Solving", "Programming Basics", "Communication", "Git", "Projects"];
}

export async function buildReadinessReport(profile: StudentProfile): Promise<ReadinessReport> {
  const targetRole = profile.dreamJob || "Software Developer";
  const required = requiredSkillsForRole(targetRole);

  const [skills, projects, attempts, tasks, hackathons, applications, internships] =
    await Promise.all([
      prisma.skill.findMany({ where: { profileId: profile.id } }),
      prisma.project.findMany({ where: { profileId: profile.id } }),
      prisma.quizAttempt.findMany({ where: { profileId: profile.id } }),
      prisma.plannerTask.findMany({ where: { profileId: profile.id } }),
      prisma.hackathonMatch.findMany({ where: { profileId: profile.id }, include: { hackathon: true } }),
      prisma.application.findMany({ where: { profileId: profile.id } }),
      prisma.internshipMatch.findMany({ where: { profileId: profile.id } }),
    ]);

  const skillMap = new Map(skills.map((skill) => [skill.name.toLowerCase(), skill]));
  const covered = required.filter((name) => (skillMap.get(name.toLowerCase())?.level ?? 0) >= 50);
  const skillsScore = Math.round((covered.length / required.length) * 100);

  const completedProjects = projects.filter((project) => project.status === "completed").length;
  const projectScore = clamp(Math.round((completedProjects / 3) * 100), 0, 100);

  const interviewAttempts = attempts.filter((attempt) =>
    ["interview", "aptitude", "reasoning"].includes(attempt.domain.toLowerCase()),
  );
  const interviewAccuracy = interviewAttempts.length
    ? Math.round(
        (interviewAttempts.reduce((sum, a) => sum + a.score / Math.max(1, a.total), 0) /
          interviewAttempts.length) *
          100,
      )
    : 0;
  const interviewScore = clamp(
    Math.round(interviewAccuracy * 0.6 + Math.min(40, interviewAttempts.length * 10)),
    0,
    100,
  );

  const completedTasks = tasks.filter((task) => task.status === "completed").length;
  const consistencyScore = clamp(Math.round((completedTasks / Math.max(10, tasks.length)) * 100), 0, 100);

  const joinedHackathons = hackathons.filter((match) => match.status === "joined").length;
  const portfolioScore = clamp(
    Math.round(
      (projects.filter((project) => project.repoUrl).length / 2) * 50 +
        Math.min(30, joinedHackathons * 15) +
        (profile.bio ? 10 : 0) +
        (skills.length >= 5 ? 10 : 0),
    ),
    0,
    100,
  );

  const applicationScore = clamp(
    Math.round(
      Math.min(60, applications.length * 20) +
        Math.min(20, internships.filter((m) => m.status === "saved").length * 5) +
        (applications.some((app) => app.status === "interview") ? 20 : 0),
    ),
    0,
    100,
  );

  const areas: ReadinessArea[] = [
    {
      key: "skills",
      label: "Required technical skills",
      score: skillsScore,
      weight: 0.3,
      detail: `${covered.length}/${required.length} of the skills ${targetRole} roles usually ask for are at 50+ on your profile.`,
    },
    {
      key: "projects",
      label: "Completed projects",
      score: projectScore,
      weight: 0.2,
      detail: `${completedProjects} of 3 target projects finished. Finished work is what interviewers ask about.`,
    },
    {
      key: "interview",
      label: "Interview practice",
      score: interviewScore,
      weight: 0.2,
      detail: interviewAttempts.length
        ? `${interviewAttempts.length} practice round${interviewAttempts.length === 1 ? "" : "s"} completed, averaging ${interviewAccuracy}%.`
        : "No interview-style practice yet. Try the Quiz module with an interview domain.",
    },
    {
      key: "portfolio",
      label: "Portfolio & GitHub",
      score: portfolioScore,
      weight: 0.15,
      detail: "Repositories, hackathon participation and a filled profile make your work easy to verify.",
    },
    {
      key: "consistency",
      label: "Consistency",
      score: consistencyScore,
      weight: 0.1,
      detail: `${completedTasks} planner tasks completed. Steady effort matters more than one big sprint.`,
    },
    {
      key: "applications",
      label: "Application activity",
      score: applicationScore,
      weight: 0.05,
      detail: applications.length
        ? `${applications.length} application${applications.length === 1 ? "" : "s"} tracked.`
        : "No applications tracked yet — save an internship to start.",
    },
  ];

  const overall = Math.round(
    areas.reduce((sum, area) => sum + area.score * area.weight, 0) /
      areas.reduce((sum, area) => sum + area.weight, 0),
  );

  const band =
    overall >= 75
      ? "Strong — keep applying"
      : overall >= 50
        ? "Building — close the top gaps"
        : overall >= 25
          ? "Getting started — focus on fundamentals"
          : "Early days — begin with one skill";

  const possessed = skills
    .filter((skill) => skill.level >= 50)
    .map((skill) => ({ name: skill.name, level: skill.level }));

  const improve = [
    ...required
      .filter((name) => (skillMap.get(name.toLowerCase())?.level ?? 0) < 50)
      .map((name) => ({
        name,
        level: skillMap.get(name.toLowerCase())?.level ?? 0,
        target: skillMap.get(name.toLowerCase())?.target ?? 70,
      })),
    ...skills
      .filter((skill) => skill.level < 50 && !required.some((r) => r.toLowerCase() === skill.name.toLowerCase()))
      .map((skill) => ({ name: skill.name, level: skill.level, target: skill.target })),
  ].slice(0, 6);

  const nextActions: string[] = [];
  if (improve[0]) nextActions.push(`Raise ${improve[0].name} to at least 50 with one focused week of practice.`);
  if (completedProjects < 3)
    nextActions.push(`Finish project ${completedProjects + 1} of 3 and push it to GitHub with a README.`);
  if (interviewAttempts.length < 3) nextActions.push("Complete three interview-style quiz rounds.");
  if (!profile.bio) nextActions.push("Add a short bio to your profile — it feeds your resume summary.");
  if (internships.every((match) => match.status === "recommended"))
    nextActions.push("Save at least one internship recommendation and note its deadline.");

  return {
    overall: clamp(overall),
    band,
    disclaimer:
      "This is a preparation signal based on your own activity in ACADEMIA. It is not a prediction of hiring outcomes.",
    areas,
    possessed,
    improve,
    nextActions: nextActions.slice(0, 4),
  };
}

/** A structured preparation plan for a target role. */
export function buildPreparationPlan(targetRole: string, department: string) {
  const track = detectTrack({ dreamJob: targetRole, department });
  const required = requiredSkillsForRole(targetRole);

  return [
    {
      title: "Technical skills",
      items: required.map((skill) => `Reach a working level in ${skill}`),
    },
    {
      title: "Programming proficiency",
      items: [
        "Solve 2 problems a week in your primary language",
        "Read and refactor someone else's code once a week",
        "Learn to write tests for your own code",
      ],
    },
    {
      title: "Domain knowledge",
      items: [
        `Follow one publication or community in ${track.label}`,
        "Be able to explain three recent developments in the field",
      ],
    },
    {
      title: "Projects to build",
      items: [
        "One project that solves a problem you actually have",
        "One project with a real user outside your friend group",
        "One project that shows data or infrastructure depth",
      ],
    },
    {
      title: "Problem solving",
      items: [
        "Work through the Problem-Solving Arena twice a week",
        "Practise explaining your approach before writing code",
      ],
    },
    {
      title: "Resume",
      items: [
        "One page, reverse chronological, no photo",
        "Every bullet starts with a verb and ends with a measurable result",
        "Tailor the top three bullets to each role you apply for",
      ],
    },
    {
      title: "GitHub portfolio",
      items: [
        "Pin your three strongest repositories",
        "Each pinned repo needs a README with problem, stack, and demo",
        "Keep a clean commit history on at least one project",
      ],
    },
    {
      title: "Interview preparation",
      items: [
        "Prepare STAR stories for three projects",
        "Practise 20 role-specific questions out loud",
        "Do one mock interview with a friend or the AI mentor",
      ],
    },
    {
      title: "Communication",
      items: [
        "Practise a 90-second introduction",
        "Be able to explain a technical decision to a non-technical listener",
      ],
    },
    {
      title: "Internships",
      items: [
        "Apply to three relevant internships per month",
        "Track every application and follow up politely after a week",
      ],
    },
  ];
}

/** Days remaining until a tracked deadline, used by the readiness page. */
export function deadlinePressure(deadline: Date | null): string {
  const days = daysUntil(deadline);
  if (days === null) return "No deadline published";
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  return `${days} day${days === 1 ? "" : "s"} left`;
}
