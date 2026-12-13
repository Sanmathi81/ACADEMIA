import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { authorizeCronRequest } from "@/lib/cron-auth";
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
async function run(request: Request) {
  const authError = authorizeCronRequest(request);
  if (authError) return authError;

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

export const GET = run;
export const POST = run;
