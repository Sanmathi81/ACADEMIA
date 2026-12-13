import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { parsePrefs } from "@/lib/notification-prefs";
import { generateSchedule, rescheduleMissed } from "@/lib/planner";

/**
 * Weekly replanning job.
 *   curl -X POST https://your-app/api/jobs/weekly-replan \
 *        -H "x-cron-secret: $CRON_SECRET"
 *
 * Moves missed work forward gently, then rebuilds the next seven days from
 * each student's current roadmap and hackathon commitments.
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

  const profiles = await prisma.studentProfile.findMany({ where: { onboarded: true } });

  let moved = 0;
  let scheduled = 0;

  for (const profile of profiles) {
    const result = await rescheduleMissed(profile);
    moved += result.moved;

    const created = await generateSchedule(profile, 7);
    scheduled += created;

    const prefs = parsePrefs(profile.notificationPrefs);
    if (prefs.planner && prefs.frequency === "weekly" && created > 0) {
      await prisma.notification.create({
        data: {
          userId: profile.userId,
          type: "planner",
          title: "Next week is planned",
          body: `${created} blocks scheduled, sized to ${profile.studyHoursPerDay}h a day with breaks between them.`,
          href: "/planner",
        },
      });
    }
  }

  return NextResponse.json({ ok: true, profiles: profiles.length, moved, scheduled });
}
