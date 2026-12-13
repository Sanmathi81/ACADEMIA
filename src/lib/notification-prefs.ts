/**
 * Notification preferences live in StudentProfile.notificationPrefs as JSON.
 * Kept in a plain module (not a "use server" action file) so both server and
 * client code can read the same defaults.
 */

export const NOTIFICATION_KEYS = [
  "planner",
  "deadlines",
  "hackathons",
  "internships",
  "milestones",
  "quizzes",
  "career",
] as const;

export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];

export type NotificationPrefs = Record<NotificationKey, boolean> & {
  frequency: "daily" | "weekly" | "off";
};

export const NOTIFICATION_LABELS: Record<NotificationKey, { label: string; hint: string }> = {
  planner: { label: "Daily learning plan", hint: "A short note when your plan for the day is ready." },
  deadlines: { label: "Upcoming deadlines", hint: "Hackathon, internship and task deadlines approaching." },
  hackathons: { label: "Weekly hackathon discovery", hint: "New matches once a week." },
  internships: { label: "Monthly internship recommendations", hint: "New matches once a month." },
  milestones: { label: "Milestone progress", hint: "When a milestone is reached or gets close." },
  quizzes: { label: "Assessments", hint: "Reminders to check a weak topic." },
  career: { label: "Career preparation", hint: "Resume, portfolio and interview nudges." },
};

export function defaultPrefs(): NotificationPrefs {
  return {
    planner: true,
    deadlines: true,
    hackathons: true,
    internships: true,
    milestones: true,
    quizzes: true,
    career: true,
    frequency: "daily",
  };
}

export function parsePrefs(raw: string | null | undefined): NotificationPrefs {
  const base = defaultPrefs();
  if (!raw) return base;

  try {
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    const prefs = { ...base };

    for (const key of NOTIFICATION_KEYS) {
      if (typeof parsed[key] === "boolean") prefs[key] = parsed[key] as boolean;
    }

    if (parsed.frequency === "weekly" || parsed.frequency === "off") {
      prefs.frequency = parsed.frequency;
    }

    return prefs;
  } catch {
    return base;
  }
}
