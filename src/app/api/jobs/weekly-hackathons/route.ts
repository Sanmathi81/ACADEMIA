import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { authorizeCronRequest } from "@/lib/cron-auth";
import { refreshHackathonMatches } from "@/lib/matching";
import { parsePrefs } from "@/lib/notification-prefs";
import { syncHackathons } from "@/lib/sources";

/**
 * Weekly hackathon discovery job.
 *
 * Run once a week by any scheduler:
 *   curl -X POST https://your-app/api/jobs/weekly-hackathons \
 *        -H "x-cron-secret: $CRON_SECRET"
 *
 * It fetches from the verified sources once, then rebuilds every onboarded
 * student's matches and notifies the ones who left that notification on.
 */
async function run(request: Request) {
  const authError = authorizeCronRequest(request);
  if (authError) return authError;

  const sync = await syncHackathons();

  const profiles = await prisma.studentProfile.findMany({
    where: { onboarded: true },
    select: { id: true, userId: true, notificationPrefs: true },
  });

  let notified = 0;

  for (const profile of profiles) {
    const full = await prisma.studentProfile.findUnique({ where: { id: profile.id } });
    if (!full) continue;

    const matched = await refreshHackathonMatches(full);
    const prefs = parsePrefs(full.notificationPrefs);

    if (prefs.hackathons && prefs.frequency !== "off" && matched > 0) {
      await prisma.notification.create({
        data: {
          userId: profile.userId,
          type: "hackathon",
          title: "Your weekly hackathon discovery is ready",
          body: `${matched} hackathons matched to your domain this week.`,
          href: "/hackathons",
        },
      });
      notified += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    sources: sync.statuses,
    saved: sync.saved,
    profiles: profiles.length,
    notified,
  });
}

export const GET = run;
export const POST = run;
