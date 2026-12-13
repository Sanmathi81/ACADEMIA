import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { parsePrefs } from "@/lib/notification-prefs";
import { addDays, daysUntil, formatDate, startOfDay } from "@/lib/utils";

/**
 * Daily reminders job.
 *   curl -X POST https://your-app/api/jobs/daily-reminders \
 *        -H "x-cron-secret: $CRON_SECRET"
 *
 * One notification per topic per day at most, so the inbox never becomes noise.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 500 },
    );
  }
  if (request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const today = startOfDay(new Date());
  const profiles = await prisma.studentProfile.findMany({
    where: { onboarded: true },
    select: { id: true, userId: true, notificationPrefs: true },
  });

  let created = 0;

  for (const profile of profiles) {
    const prefs = parsePrefs(profile.notificationPrefs);
    if (prefs.frequency === "off") continue;

    const existingToday = await prisma.notification.count({
      where: { userId: profile.userId, createdAt: { gte: today } },
    });
    // A daily digest is one message, not five.
    if (existingToday > 0) continue;

    const lines: string[] = [];

    if (prefs.planner) {
      const todayTasks = await prisma.plannerTask.count({
        where: {
          profileId: profile.id,
          status: "pending",
          date: { gte: today, lt: addDays(today, 1) },
        },
      });
      if (todayTasks > 0) {
        lines.push(`${todayTasks} block${todayTasks === 1 ? "" : "s"} planned for today.`);
      }
    }

    if (prefs.deadlines) {
      const [hackathons, internships] = await Promise.all([
        prisma.hackathonMatch.findMany({
          where: { profileId: profile.id, status: "joined" },
          include: { hackathon: true },
        }),
        prisma.internshipMatch.findMany({
          where: { profileId: profile.id, status: "saved" },
          include: { opportunity: true },
        }),
      ]);

      for (const match of hackathons) {
        const days = daysUntil(match.hackathon.submissionDeadline ?? match.hackathon.registrationDeadline);
        if (days !== null && days >= 0 && days <= 7) {
          lines.push(`${match.hackathon.title} closes in ${days} day${days === 1 ? "" : "s"}.`);
        }
      }
      for (const match of internships) {
        const days = daysUntil(match.opportunity.applicationDeadline);
        if (days !== null && days >= 0 && days <= 7) {
          lines.push(
            `${match.opportunity.role} at ${match.opportunity.company} — apply by ${formatDate(match.opportunity.applicationDeadline)}.`,
          );
        }
      }
    }

    if (prefs.milestones) {
      const milestone = await prisma.milestone.findFirst({
        where: { profileId: profile.id, status: "current" },
      });
      if (milestone) {
        lines.push(`Next milestone: ${milestone.title} (${milestone.current}/${milestone.target}).`);
      }
    }

    if (prefs.quizzes) {
      const lastAttempt = await prisma.quizAttempt.findFirst({
        where: { profileId: profile.id },
        orderBy: { createdAt: "desc" },
      });
      const daysSince = lastAttempt
        ? Math.floor((Date.now() - lastAttempt.createdAt.getTime()) / 86_400_000)
        : null;
      if (daysSince === null || daysSince >= 7) {
        lines.push("A short assessment would show which topics to revisit.");
      }
    }

    if (lines.length === 0) continue;

    await prisma.notification.create({
      data: {
        userId: profile.userId,
        type: prefs.planner ? "planner" : "career",
        title: "Today, in one line",
        body: lines.slice(0, 4).join(" "),
        href: "/dashboard",
      },
    });
    created += 1;
  }

  return NextResponse.json({ ok: true, profiles: profiles.length, created });
}
