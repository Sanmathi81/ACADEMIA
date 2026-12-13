import Link from "next/link";

import {
  refreshHackathonsAction,
  saveHackathonAction,
  setHackathonStatusAction,
} from "@/app/actions/opportunities";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, PageHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshHackathonMatches } from "@/lib/matching";
import { HACKATHON_MANUAL_SOURCES, lastFetched, syncHackathons } from "@/lib/sources";
import type { SourceStatus } from "@/lib/sources/types";
import { daysUntil, formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "Hackathon Discovery" };

export default async function HackathonsPage() {
  const { profile } = await requireProfile();

  const stored = await prisma.hackathon.count();
  let statuses: SourceStatus[] = [];

  // First visit (or an empty database) fetches once so the page is never a
  // blank screen — but it is a real fetch, and a failure is reported honestly.
  if (stored === 0) {
    const result = await syncHackathons();
    statuses = result.statuses;
  }

  let matches = await prisma.hackathonMatch.findMany({
    where: { profileId: profile.id },
    include: { hackathon: true },
    orderBy: { score: "desc" },
  });

  if (matches.length === 0 && (await prisma.hackathon.count()) > 0) {
    await refreshHackathonMatches(profile);
    matches = await prisma.hackathonMatch.findMany({
      where: { profileId: profile.id },
      include: { hackathon: true },
      orderBy: { score: "desc" },
    });
  }

  const { hackathons: fetchedAt } = await lastFetched();
  const visible = matches.filter((match) => match.status !== "dismissed");
  const joined = visible.filter((match) => match.status === "joined");
  const saved = visible.filter((match) => match.status === "saved");
  const totalHackathons = await prisma.hackathon.count();
  const failed = statuses.filter((status) => !status.ok);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Weekly · refreshed once a week"
        title="Your Weekly Hackathon Discovery"
        description="Fetched from the sources below, matched to your department, skills and level. Every card links to the original page — always confirm dates and eligibility there."
        action={
          <form action={refreshHackathonsAction}>
            <SubmitButton pendingLabel="Fetching sources…">Refresh now</SubmitButton>
          </form>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Badge tone="neutral">{totalHackathons} hackathons stored</Badge>
        <Badge tone="neutral">{visible.length} matched to you</Badge>
        <Badge tone="brand">{joined.length} joined</Badge>
        <span>
          Last fetched from source: {fetchedAt ? formatDate(fetchedAt) : "never"}
        </span>
      </div>

      {failed.length > 0 ? (
        <Card className="border-warm-400/40 bg-warm-100/60">
          <p className="text-sm font-semibold text-warm-600">Some sources could not be reached</p>
          <ul className="mt-1 space-y-1 text-sm text-ink-700">
            {failed.map((status) => (
              <li key={status.source}>
                · <strong>{status.label}</strong>: {status.reason ?? "unavailable"}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink-700">
            Nothing was invented to fill the gap. Browse the official portals below instead.
          </p>
        </Card>
      ) : null}

      {joined.length > 0 ? (
        <Card className="border-brand-300 bg-brand-50/50">
          <p className="text-sm font-semibold text-ink-900">Hackathon preparation mode is on</p>
          <ul className="mt-2 space-y-1.5">
            {joined.map((match) => (
              <li key={match.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-ink-800">{match.hackathon.title}</span>
                <div className="flex gap-2">
                  <Link href={`/hackathons/${match.hackathonId}`} className="btn-secondary btn-sm">
                    Workspace
                  </Link>
                  <Link href="/mentor?mode=hackathon" className="btn-primary btn-sm">
                    Plan with mentor
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          title="No live hackathons available right now"
          description={
            failed.length > 0
              ? "The source could not be reached, so there is nothing verified to show. This page never fills the gap with invented listings."
              : "The sources responded but returned no open hackathons matching your profile. Check the official portals below, or refresh in a few days."
          }
          icon="◇"
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((match) => {
            const hackathon = match.hackathon;
            const themes = parseList(hackathon.themes);
            const skills = parseList(match.skills);
            const preparation = parseList(match.preparation);
            const ideas = parseList(match.projectIdeas);
            const days = daysUntil(hackathon.registrationDeadline ?? hackathon.submissionDeadline);
            const closed = days !== null && days < 0;

            return (
              <li key={match.id}>
                <Card className={match.status === "joined" ? "border-brand-300" : ""}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink-900">{hackathon.title}</h2>
                        <Badge tone="brand">{match.score}% match</Badge>
                        {hackathon.beginnerFriendly ? <Badge tone="mint">beginner friendly (estimate)</Badge> : null}
                        {closed ? <Badge tone="danger">closed</Badge> : null}
                        {match.status !== "recommended" ? <Badge tone="warm">{match.status}</Badge> : null}
                      </div>
                      <p className="muted mt-1">
                        {hackathon.organization || "Organiser not published"} · {hackathon.mode} ·{" "}
                        <span className="font-medium">Source: {hackathon.sourceName}</span>
                      </p>
                    </div>

                    <a
                      href={hackathon.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="btn-secondary btn-sm"
                    >
                      Official page ↗
                    </a>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-ink-50 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Registration deadline</p>
                      <p className="mt-0.5 text-sm text-ink-800">
                        {hackathon.registrationDeadline
                          ? formatDate(hackathon.registrationDeadline)
                          : "Not published by the source"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Submission deadline</p>
                      <p className="mt-0.5 text-sm text-ink-800">
                        {hackathon.submissionDeadline
                          ? formatDate(hackathon.submissionDeadline)
                          : "Not published by the source"}
                        {days !== null && !closed ? ` · ${days} day${days === 1 ? "" : "s"} left` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-sm">
                    <p>
                      <span className="font-semibold text-ink-900">Themes: </span>
                      <span className="text-ink-700">
                        {themes.length ? themes.join(", ") : "Not published by the source"}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-ink-900">Eligibility: </span>
                      <span className="text-ink-700">
                        {hackathon.eligibility || "Not published in the source feed — check the official page"}
                      </span>
                    </p>
                    {hackathon.prizeInfo ? (
                      <p>
                        <span className="font-semibold text-ink-900">Prizes: </span>
                        <span className="text-ink-700">{hackathon.prizeInfo}</span>
                      </p>
                    ) : null}
                    <p className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-ink-800">
                      <span className="font-semibold">Why this matches you: </span>
                      {match.reason}
                    </p>
                  </div>

                  <details className="mt-3 rounded-xl border border-ink-200 p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-ink-800">
                      Skills needed, what to prepare, project directions
                    </summary>
                    <div className="mt-3 space-y-3 text-sm text-ink-700">
                      <div>
                        <p className="font-semibold text-ink-900">Skills required</p>
                        <p>{skills.length ? skills.join(", ") : "No specific skills published"}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-ink-900">What to prepare</p>
                        <ul className="mt-1 space-y-1">
                          {preparation.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-ink-900">Suggested project directions</p>
                        <ul className="mt-1 space-y-1">
                          {ideas.map((idea) => (
                            <li key={idea}>· {idea}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {match.status !== "joined" ? (
                      <form action={setHackathonStatusAction}>
                        <input type="hidden" name="matchId" value={match.id} />
                        <input type="hidden" name="status" value="joined" />
                        <SubmitButton pendingLabel="Joining…">I&apos;m joining this</SubmitButton>
                      </form>
                    ) : (
                      <Link href={`/hackathons/${hackathon.id}`} className="btn-primary btn-sm">
                        Open workspace
                      </Link>
                    )}

                    {match.status !== "saved" ? (
                      <form action={saveHackathonAction}>
                        <input type="hidden" name="matchId" value={match.id} />
                        <SubmitButton variant="secondary" pendingLabel="Saving…">
                          Save for later
                        </SubmitButton>
                      </form>
                    ) : null}

                    <form action={setHackathonStatusAction}>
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

      {saved.length > 0 ? (
        <p className="text-xs text-ink-500">
          {saved.length} saved for later: {saved.map((match) => match.hackathon.title).join(", ")}
        </p>
      ) : null}

      <Card>
        <h2 className="section-title">Official portals we cannot fetch automatically</h2>
        <p className="muted mt-1">
          These sources publish hackathons without a verified machine-readable feed. We link straight
          to them instead of guessing at their contents.
        </p>
        <ul className="mt-3 space-y-2">
          {HACKATHON_MANUAL_SOURCES.map((source) => (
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
