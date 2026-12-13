import "server-only";

import { prisma } from "@/lib/db";
import { fetchArbeitnowInternships } from "@/lib/sources/arbeitnow";
import { fetchDevpostHackathons, HACKATHON_MANUAL_SOURCES } from "@/lib/sources/devpost";
import { fetchInternshalaInternships, INTERNSHIP_MANUAL_SOURCES } from "@/lib/sources/internshala";
import type { SourceStatus } from "@/lib/sources/types";
import { toList } from "@/lib/utils";

/**
 * Runs the hackathon discovery job: fetch from verified sources, then upsert.
 * Nothing is written unless it came from the source.
 */
export async function syncHackathons(): Promise<{ statuses: SourceStatus[]; saved: number }> {
  const statuses: SourceStatus[] = [];
  let saved = 0;

  if (process.env.OPPORTUNITY_LIVE_FETCH === "false") {
    return {
      statuses: [
        {
          source: "devpost",
          label: "Devpost",
          ok: false,
          count: 0,
          reason: "Live fetching is disabled by OPPORTUNITY_LIVE_FETCH=false.",
        },
      ],
      saved: 0,
    };
  }

  const devpost = await fetchDevpostHackathons(3);
  statuses.push({
    source: "devpost",
    label: "Devpost",
    ok: devpost.ok,
    count: devpost.items.length,
    reason: devpost.reason,
  });

  for (const item of devpost.items) {
    await prisma.hackathon.upsert({
      where: { externalId: item.externalId },
      create: {
        externalId: item.externalId,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        title: item.title,
        organization: item.organization,
        mode: item.mode,
        themes: toList(item.themes),
        eligibility: item.eligibility,
        description: item.description,
        prizeInfo: item.prizeInfo,
        registrationDeadline: item.registrationDeadline,
        submissionDeadline: item.submissionDeadline,
        beginnerFriendly: item.beginnerFriendly,
        verified: true,
        fetchedAt: new Date(),
      },
      update: {
        title: item.title,
        organization: item.organization,
        mode: item.mode,
        themes: toList(item.themes),
        description: item.description,
        prizeInfo: item.prizeInfo,
        submissionDeadline: item.submissionDeadline,
        beginnerFriendly: item.beginnerFriendly,
        fetchedAt: new Date(),
      },
    });
    saved += 1;
  }

  return { statuses, saved };
}

/** Runs the internship discovery job. */
export async function syncInternships(): Promise<{ statuses: SourceStatus[]; saved: number }> {
  const statuses: SourceStatus[] = [];
  let saved = 0;

  if (process.env.OPPORTUNITY_LIVE_FETCH === "false") {
    return {
      statuses: [
        {
          source: "internshala",
          label: "Internshala",
          ok: false,
          count: 0,
          reason: "Live fetching is disabled by OPPORTUNITY_LIVE_FETCH=false.",
        },
      ],
      saved: 0,
    };
  }

  // Two independent sources: if one is empty or unreachable the other still
  // provides genuine listings, and each source is reported separately.
  const [internshala, arbeitnow] = await Promise.all([
    fetchInternshalaInternships(3),
    fetchArbeitnowInternships(),
  ]);

  statuses.push(
    {
      source: "internshala",
      label: "Internshala",
      ok: internshala.ok,
      count: internshala.items.length,
      reason: internshala.reason,
    },
    {
      source: "arbeitnow",
      label: "Arbeitnow",
      ok: arbeitnow.ok,
      count: arbeitnow.items.length,
      reason: arbeitnow.reason,
    },
  );

  for (const item of [...internshala.items, ...arbeitnow.items]) {
    await prisma.internshipOpportunity.upsert({
      where: { externalId: item.externalId },
      create: {
        externalId: item.externalId,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        company: item.company,
        role: item.role,
        location: item.location,
        workMode: item.workMode,
        duration: item.duration,
        stipend: item.stipend,
        eligibility: item.eligibility,
        skills: toList(item.skills),
        domain: item.domain,
        description: item.description,
        applicationDeadline: item.applicationDeadline,
        verified: true,
        fetchedAt: new Date(),
      },
      update: {
        company: item.company,
        role: item.role,
        location: item.location,
        workMode: item.workMode,
        duration: item.duration,
        stipend: item.stipend,
        skills: toList(item.skills),
        domain: item.domain,
        description: item.description,
        applicationDeadline: item.applicationDeadline,
        fetchedAt: new Date(),
      },
    });
    saved += 1;
  }

  return { statuses, saved };
}

/** Human-readable "last refreshed" for each opportunity type. */
export async function lastFetched(): Promise<{ hackathons: Date | null; internships: Date | null }> {
  const [hackathon, internship] = await Promise.all([
    prisma.hackathon.findFirst({ orderBy: { fetchedAt: "desc" }, select: { fetchedAt: true } }),
    prisma.internshipOpportunity.findFirst({
      orderBy: { fetchedAt: "desc" },
      select: { fetchedAt: true },
    }),
  ]);
  return { hackathons: hackathon?.fetchedAt ?? null, internships: internship?.fetchedAt ?? null };
}

export { HACKATHON_MANUAL_SOURCES, INTERNSHIP_MANUAL_SOURCES };
