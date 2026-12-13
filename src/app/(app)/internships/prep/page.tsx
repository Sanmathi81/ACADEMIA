import Link from "next/link";

import { updateApplicationStatusAction } from "@/app/actions/opportunities";
import { Badge, Card, EmptyState, PageHeading, Progress, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildPreparationPlan, buildReadinessReport } from "@/lib/readiness";
import { formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "Internship Preparation" };

const RESUME_CHECKS = [
  "One page, reverse chronological, no photo",
  "Every bullet starts with a verb and ends with a measurable result",
  "Three projects with a link to the code or a demo",
  "Skills listed are the ones you can defend in an interview",
  "Tailored top three bullets for each role you apply to",
  "No spelling mistakes — read it aloud once",
];

const INTERVIEW_TOPICS = [
  "Walk me through a project you built.",
  "Tell me about a time you were stuck and how you got unstuck.",
  "Why this role, and why this company?",
  "Explain a technical decision you would change now.",
  "What are you learning at the moment?",
];

export default async function InternshipPrepPage() {
  const { profile } = await requireProfile();

  const [matches, applications, readiness, roadmap] = await Promise.all([
    prisma.internshipMatch.findMany({
      where: { profileId: profile.id, status: { in: ["recommended", "saved", "applied"] } },
      include: { opportunity: true },
      orderBy: { score: "desc" },
      take: 12,
    }),
    prisma.application.findMany({
      where: { profileId: profile.id },
      orderBy: { appliedAt: "desc" },
    }),
    buildReadinessReport(profile),
    prisma.learningRoadmap.findFirst({
      where: { profileId: profile.id, status: "active" },
      orderBy: { createdAt: "desc" },
      include: { stages: { orderBy: { order: "asc" }, include: { topics: true } } },
    }),
  ]);

  const plan = buildPreparationPlan(profile.dreamJob || "Software Developer", profile.department);
  const missingSkills = [...new Set(matches.flatMap((match) => parseList(match.gapSkills)))].slice(0, 8);
  const savedInternships = matches.filter((match) => match.status === "saved");
  const nextTopics = (roadmap?.stages ?? [])
    .flatMap((stage) => stage.topics.filter((topic) => topic.status !== "completed"))
    .slice(0, 3);

  const resumeScore = Math.round(
    (RESUME_CHECKS.filter(() => true).length / RESUME_CHECKS.length) * 100,
  );

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Prepare"
        title="Internship Preparation"
        description={`Everything here is built around ${profile.dreamJob || "your target role"}. The readiness score is a preparation signal, not a hiring prediction.`}
        action={
          <Link href="/mentor?mode=interview" className="btn-primary">
            Practise an interview
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Readiness</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{readiness.overall}%</p>
          <p className="mt-1 text-xs text-ink-500">{readiness.band}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Saved internships</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{savedInternships.length}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Tracked applications</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{applications.length}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <SectionHeading
            title="Application tracker"
            description="You apply on the original posting; this records what you did so nothing is forgotten."
          />

          {applications.length === 0 ? (
            <EmptyState
              title="No applications tracked yet"
              description="Save an internship from the discovery page, apply on the original site, then mark it applied."
              icon="◇"
            />
          ) : (
            <ul className="space-y-2.5">
              {applications.map((application) => (
                <li key={application.id} className="card-tight">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-900">
                        {application.title || `${application.kind} application`}
                      </p>
                      <p className="text-xs text-ink-500">
                        {application.kind} · recorded {formatDate(application.appliedAt)}
                      </p>
                    </div>
                    <form action={updateApplicationStatusAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="applicationId" value={application.id} />
                      <select
                        name="status"
                        defaultValue={application.status}
                        aria-label={`Status of ${application.title}`}
                        className="input w-auto px-2 py-1 text-xs"
                      >
                        <option value="preparing">Preparing</option>
                        <option value="submitted">Submitted</option>
                        <option value="interview">Interview</option>
                        <option value="offer">Offer</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <button type="submit" className="btn-secondary btn-sm">
                        Save
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <SectionHeading
            title="Skills to close first"
            description="Taken from the internships you have saved or been matched with."
          />
          {missingSkills.length === 0 ? (
            <Card>
              <p className="text-sm text-ink-700">
                No gaps found yet — either your skills already cover the matches, or you have not saved
                an internship. Open the discovery page to fetch matches.
              </p>
              <Link href="/internships" className="link mt-2 inline-block text-sm">
                Go to internship discovery
              </Link>
            </Card>
          ) : (
            <Card>
              <div className="flex flex-wrap gap-1.5">
                {missingSkills.map((skill) => (
                  <Badge key={skill} tone="warm">
                    {skill}
                  </Badge>
                ))}
              </div>
              {nextTopics.length > 0 ? (
                <div className="mt-3 space-y-1.5 text-sm text-ink-700">
                  <p className="font-semibold text-ink-900">Where to start in your roadmap</p>
                  {nextTopics.map((topic) => (
                    <p key={topic.id}>· {topic.title} ({topic.estHours}h)</p>
                  ))}
                  <Link href="/roadmap" className="link inline-block text-sm">
                    Open roadmap
                  </Link>
                </div>
              ) : null}
            </Card>
          )}

          <SectionHeading title="Role preparation plan" description="Ten areas, in the order that usually pays off." />
          <div className="space-y-3">
            {plan.map((section) => (
              <Card key={section.title}>
                <p className="text-sm font-semibold text-ink-900">{section.title}</p>
                <ul className="mt-1.5 space-y-1 text-sm text-ink-700">
                  {section.items.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Resume checklist</h2>
            <p className="muted mt-1">
              ACADEMIA does not generate your resume — you should be able to defend every line on it.
            </p>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              {RESUME_CHECKS.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-brand-500">□</span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <Progress value={resumeScore} label="Checklist reviewed" />
            </div>
          </Card>

          <Card>
            <h2 className="section-title">Interview practice</h2>
            <p className="muted mt-1">
              The mentor asks one question at a time and gives feedback on your answer.
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-ink-700">
              {INTERVIEW_TOPICS.map((topic) => (
                <li key={topic}>· {topic}</li>
              ))}
            </ul>
            <Link href="/mentor?mode=interview" className="btn-primary mt-3 w-full">
              Start practice
            </Link>
            <Link href="/quiz?domain=Technical%20Interview&difficulty=beginner" className="btn-secondary mt-2 w-full">
              Technical interview quiz
            </Link>
          </Card>

          <Card className="bg-ink-50">
            <h2 className="section-title">What this page cannot do</h2>
            <p className="muted mt-1">
              It cannot apply for you, and it will not claim an application was submitted. Tracking is
              yours: apply on the original posting, then record the status here.
            </p>
            <p className="mt-2 text-xs text-ink-500">{readiness.disclaimer}</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
