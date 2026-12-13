import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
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
