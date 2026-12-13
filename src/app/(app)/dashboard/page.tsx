import { DashboardClient } from "@/components/dashboard-client";
import { isAiConfigured } from "@/lib/ai/gemini";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { milestoneSummary, syncMilestones } from "@/lib/milestones";
import { buildReadinessReport } from "@/lib/readiness";
import { addDays, dateInputValue, parseList, startOfDay } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

function isoDate(date: Date | null): string | null {
  return date?.toISOString() ?? null;
}

export default async function DashboardPage() {
  const { user, profile } = await requireProfile();
  await syncMilestones(profile.id);

  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);

  const [
    tasks,
    roadmap,
    skills,
    challengeAttempts,
    solvedChallenges,
    readiness,
    milestones,
    unread,
    hackathonMatch,
    internshipMatch,
  ] = await Promise.all([
    prisma.plannerTask.findMany({
      where: { profileId: profile.id, date: { gte: today, lt: tomorrow } },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    }),
    prisma.learningRoadmap.findFirst({
      where: { profileId: profile.id, status: "active" },
      orderBy: { createdAt: "desc" },
      include: { stages: { orderBy: { order: "asc" }, include: { topics: true } } },
    }),
    prisma.skill.count({ where: { profileId: profile.id } }),
    prisma.challengeAttempt.count({ where: { profileId: profile.id } }),
    prisma.challengeAttempt.count({ where: { profileId: profile.id, solved: true } }),
    buildReadinessReport(profile),
    prisma.milestone.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    prisma.hackathonMatch.findFirst({
      where: { profileId: profile.id, status: { not: "dismissed" }, hackathon: { verified: true } },
      include: { hackathon: true },
      orderBy: { score: "desc" },
    }),
    prisma.internshipMatch.findFirst({
      where: { profileId: profile.id, status: { not: "dismissed" }, opportunity: { verified: true } },
      include: { opportunity: true },
      orderBy: { score: "desc" },
    }),
  ]);

  const topics = roadmap?.stages.flatMap((stage) => stage.topics) ?? [];
  const completedTopics = topics.filter((topic) => topic.status === "completed").length;
  const learningProgress = topics.length ? Math.round((completedTopics / topics.length) * 100) : 0;
  const practiceProgress = challengeAttempts
    ? Math.round((solvedChallenges / challengeAttempts) * 100)
    : 0;
  const focusTasks = [...tasks]
    .sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed"))
    .slice(0, 3);
  const currentMilestone = milestones.find((milestone) => milestone.status === "current") ?? null;
  const completedMilestones = milestones
    .filter((milestone) => milestone.status === "completed")
    .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0));
  const summary = await milestoneSummary(profile.id);
  const currentStage = !topics.length || learningProgress < 100
    ? "learn"
    : solvedChallenges === 0
      ? "practice"
      : "grow";

  const nextSuggestion = !topics.length
    ? "Start a learning roadmap"
    : learningProgress < 100
      ? "Continue your learning"
      : solvedChallenges === 0
        ? "Try a short challenge"
        : "Explore your next career step";
  const suggestionHref = !topics.length || learningProgress < 100
    ? "/roadmap"
    : solvedChallenges === 0
      ? "/arena"
      : "/readiness";
  const now = new Date();

  return (
    <DashboardClient
      name={user.name.split(" ")[0] || user.name}
      department={profile.department || profile.domain}
      goal={profile.dreamJob}
      greeting={now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening"}
      todayLabel={new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(today)}
      tomorrowKey={dateInputValue(tomorrow)}
      tasks={focusTasks.map((task) => ({
        id: task.id,
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        status: task.status,
        date: dateInputValue(task.date),
        durationMin: task.durationMin,
      }))}
      todayComplete={tasks.filter((task) => task.status === "completed").length}
      todayTotal={tasks.length}
      learnProgress={learningProgress}
      learnDetail={
        topics.length
          ? `${completedTopics} of ${topics.length} roadmap topics explored`
          : "A roadmap can help you find a comfortable place to begin."
      }
      practiceProgress={practiceProgress}
      practiceDetail={
        challengeAttempts
          ? `${solvedChallenges} of ${challengeAttempts} challenges solved`
          : "No challenges yet. Try one whenever you feel ready."
      }
      growProgress={readiness.overall}
      growDetail="A snapshot of your skills, projects, and career preparation."
      currentStage={currentStage}
      nextSuggestion={nextSuggestion}
      suggestionHref={suggestionHref}
      hackathon={
        hackathonMatch
          ? {
              matchId: hackathonMatch.id,
              id: hackathonMatch.hackathonId,
              title: hackathonMatch.hackathon.title,
              organization: hackathonMatch.hackathon.organization,
              sourceUrl: hackathonMatch.hackathon.sourceUrl,
              deadline: isoDate(
                hackathonMatch.hackathon.registrationDeadline ??
                  hackathonMatch.hackathon.submissionDeadline,
              ),
              eligibility: hackathonMatch.hackathon.eligibility,
              themes: parseList(hackathonMatch.hackathon.themes),
              status: hackathonMatch.status,
              verified: hackathonMatch.hackathon.verified,
            }
          : null
      }
      internship={
        internshipMatch
          ? {
              matchId: internshipMatch.id,
              role: internshipMatch.opportunity.role,
              company: internshipMatch.opportunity.company,
              sourceUrl: internshipMatch.opportunity.sourceUrl,
              deadline: isoDate(internshipMatch.opportunity.applicationDeadline),
              eligibility: internshipMatch.opportunity.eligibility,
              duration: internshipMatch.opportunity.duration,
              skills: parseList(internshipMatch.opportunity.skills),
              status: internshipMatch.status,
              verified: internshipMatch.opportunity.verified,
            }
          : null
      }
      currentMilestone={
        currentMilestone
          ? {
              title: currentMilestone.title,
              description: currentMilestone.description,
              current: currentMilestone.current,
              target: currentMilestone.target,
            }
          : null
      }
      completedMilestones={completedMilestones.map((milestone) => ({
        title: milestone.title,
        completedAt: isoDate(milestone.completedAt),
      }))}
      milestoneCount={summary.completed}
      milestoneTotal={summary.total}
      trackedSkills={skills}
      aiConfigured={isAiConfigured()}
      unread={unread}
    />
  );
}
