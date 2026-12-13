import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { refreshInternshipMatches } from "@/lib/matching";
import { parsePrefs } from "@/lib/notification-prefs";
import { syncInternships } from "@/lib/sources";

/**
 * Monthly internship discovery job.
 *   curl -X POST https://your-app/api/jobs/monthly-internships \
 *        -H "x-cron-secret: $CRON_SECRET"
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

  const sync = await syncInternships();

  const profiles = await prisma.studentProfile.findMany({
    where: { onboarded: true },
    select: { id: true, userId: true },
  });

  let notified = 0;

  for (const profile of profiles) {
    const full = await prisma.studentProfile.findUnique({ where: { id: profile.id } });
    if (!full) continue;

    const matched = await refreshInternshipMatches(full);
    const prefs = parsePrefs(full.notificationPrefs);

    if (prefs.internships && prefs.frequency !== "off" && matched > 0) {
      await prisma.notification.create({
        data: {
          userId: profile.userId,
          type: "internship",
          title: "Your monthly internship recommendations are ready",
          body: `${matched} internships matched to your degree, skills and preferred work mode.`,
          href: "/internships",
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
