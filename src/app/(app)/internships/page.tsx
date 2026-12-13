import Link from "next/link";

import { refreshInternshipsAction, setInternshipStatusAction } from "@/app/actions/opportunities";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, PageHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshInternshipMatches } from "@/lib/matching";
import { INTERNSHIP_MANUAL_SOURCES, lastFetched, syncInternships } from "@/lib/sources";
import type { SourceStatus } from "@/lib/sources/types";
import { daysUntil, formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "Internship Discovery" };

export default async function InternshipsPage() {
  const { profile } = await requireProfile();

  const stored = await prisma.internshipOpportunity.count();
  let statuses: SourceStatus[] = [];

  if (stored === 0) {
    const result = await syncInternships();
    statuses = result.statuses;
  }

  let matches = await prisma.internshipMatch.findMany({
    where: { profileId: profile.id },
    include: { opportunity: true },
    orderBy: { score: "desc" },
  });

  if (matches.length === 0 && (await prisma.internshipOpportunity.count()) > 0) {
    await refreshInternshipMatches(profile);
    matches = await prisma.internshipMatch.findMany({
      where: { profileId: profile.id },
      include: { opportunity: true },
      orderBy: { score: "desc" },
    });
  }

  const { internships: fetchedAt } = await lastFetched();
  const visible = matches.filter((match) => match.status !== "dismissed");
  const applied = visible.filter((match) => match.status === "applied");
  const saved = visible.filter((match) => match.status === "saved");
  const failed = statuses.filter((status) => !status.ok);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Monthly · refreshed once a month"
        title="Monthly Internship Recommendations"
        description="Matched on your degree, department, skills, preferred domain, work mode and location. Every card links to the original posting — apply there."
        action={
          <form action={refreshInternshipsAction}>
            <SubmitButton pendingLabel="Fetching sources…">Refresh now</SubmitButton>
          </form>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Badge tone="neutral">{visible.length} matched to you</Badge>
        <Badge tone="brand">{saved.length} saved</Badge>
        <Badge tone="mint">{applied.length} marked applied</Badge>
        <span>Last fetched from source: {fetchedAt ? formatDate(fetchedAt) : "never"}</span>
      </div>

      {failed.length > 0 ? (
        <Card className="border-warm-400/40 bg-warm-100/60">
          <p className="text-sm font-semibold text-warm-600">A source could not be reached</p>
          <ul className="mt-1 space-y-1 text-sm text-ink-700">
            {failed.map((status) => (
              <li key={status.source}>
                · <strong>{status.label}</strong>: {status.reason ?? "unavailable"}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink-700">
            No placeholder internships were generated. Use the official portals at the bottom of this
            page.
          </p>
        </Card>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          title="No verified internships to show right now"
          description={
            failed.length > 0
              ? "The source was unreachable, so there is nothing genuine to display. ACADEMIA will not invent listings to fill the page."
              : "The source responded but had no open internships matching your filters. Check the official portals below, or refresh next month."
          }
          icon="◇"
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((match) => {
            const opportunity = match.opportunity;
            const skills = parseList(opportunity.skills);
            const gaps = parseList(match.gapSkills);
            const days = daysUntil(opportunity.applicationDeadline);
            const closed = days !== null && days < 0;

            return (
              <li key={match.id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink-900">{opportunity.role}</h2>
                        <Badge tone="brand">{match.score}% match</Badge>
                        {closed ? <Badge tone="danger">closed</Badge> : null}
                        {match.status !== "recommended" ? <Badge tone="warm">{match.status}</Badge> : null}
                      </div>
                      <p className="muted mt-1">
                        {opportunity.company} · <span className="font-medium">Source: {opportunity.sourceName}</span>
                      </p>
                    </div>
                    <a
                      href={opportunity.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="btn-secondary btn-sm"
                    >
                      Original posting ↗
                    </a>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: "Location", value: opportunity.location || "Not specified" },
                      { label: "Work mode", value: opportunity.workMode || "Not specified" },
                      { label: "Duration", value: opportunity.duration || "Not specified" },
                      { label: "Stipend", value: opportunity.stipend || "Not disclosed" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl bg-ink-50 p-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                          {item.label}
                        </dt>
                        <dd className="mt-0.5 text-sm text-ink-800">{item.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-3 space-y-2 text-sm">
                    <p>
                      <span className="font-semibold text-ink-900">Application deadline: </span>
                      <span className="text-ink-700">
                        {opportunity.applicationDeadline
                          ? formatDate(opportunity.applicationDeadline)
                          : "Not published by the source"}
                        {days !== null && !closed ? ` · ${days} day${days === 1 ? "" : "s"} left` : ""}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-ink-900">Eligibility: </span>
                      <span className="text-ink-700">
                        {opportunity.eligibility || "Not published in the source feed — confirm on the posting"}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-ink-900">Skills to highlight: </span>
                      <span className="text-ink-700">
                        {skills.length
                          ? `${skills.join(", ")} (inferred from the role — not published as a list by the source)`
                          : "Not published by the source"}
                      </span>
                    </p>
                    <p className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-ink-800">
                      <span className="font-semibold">Why this internship matches you: </span>
                      {match.reason}
                    </p>
                    {gaps.length > 0 ? (
                      <p className="rounded-xl border border-warm-400/40 bg-warm-100/60 p-3 text-ink-800">
                        <span className="font-semibold">Skills to improve before you apply: </span>
                        {gaps.join(", ")}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {match.status !== "saved" && match.status !== "applied" ? (
                      <form action={setInternshipStatusAction}>
                        <input type="hidden" name="matchId" value={match.id} />
                        <input type="hidden" name="status" value="saved" />
                        <SubmitButton variant="secondary" pendingLabel="Saving…">
                          Save
                        </SubmitButton>
                      </form>
                    ) : null}

                    {match.status !== "applied" ? (
                      <form action={setInternshipStatusAction}>
                        <input type="hidden" name="matchId" value={match.id} />
                        <input type="hidden" name="status" value="applied" />
                        <SubmitButton pendingLabel="Recording…">I applied</SubmitButton>
                      </form>
                    ) : (
                      <span className="badge badge-mint">Recorded — you applied on the original site</span>
                    )}

                    <form action={setInternshipStatusAction}>
                      <input type="hidden" name="matchId" value={match.id} />
                      <input type="hidden" name="status" value="dismissed" />
                      <SubmitButton variant="ghost" pendingLabel="Hiding…">
                        Not for me
                      </SubmitButton>
                    </form>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Card className="bg-ink-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink-900">Ready to apply?</p>
            <p className="muted mt-0.5">
              The preparation page has a resume checklist, interview practice and an application tracker.
            </p>
          </div>
          <Link href="/internships/prep" className="btn-primary">
            Open internship preparation
          </Link>
        </div>
      </Card>

      <Card>
        <h2 className="section-title">Official portals we cannot fetch automatically</h2>
        <p className="muted mt-1">
          These sources have no verified machine-readable feed, so we link to them directly rather than
          guessing at their contents.
        </p>
        <ul className="mt-3 space-y-2">
          {INTERNSHIP_MANUAL_SOURCES.map((source) => (
            <li key={source.url} className="rounded-xl border border-ink-100 p-3">
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-sm font-semibold text-brand-600 hover:underline"
              >
                {source.name} ↗
              </a>
              <p className="mt-0.5 text-xs text-ink-500">{source.note}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
