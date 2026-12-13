import Link from "next/link";

import { Badge, Card, LinkButton, PageHeading, Progress } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildPreparationPlan, buildReadinessReport } from "@/lib/readiness";

export const metadata = { title: "Job Readiness" };

export default async function ReadinessPage() {
  const { profile } = await requireProfile();

  const [report, internships] = await Promise.all([
    buildReadinessReport(profile),
    prisma.internshipMatch.findMany({
      where: { profileId: profile.id, status: { in: ["recommended", "saved"] } },
      include: { opportunity: true },
      orderBy: { score: "desc" },
      take: 3,
    }),
  ]);

  const plan = buildPreparationPlan(profile.dreamJob || "Software Developer", profile.department);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Career"
        title="Job Readiness"
        description={`Preparation for ${profile.dreamJob || "your target role"}, measured from your own activity.`}
        action={<LinkButton href="/profile" variant="secondary">Change target role</LinkButton>}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Overall readiness</p>
            <p className="mt-1 text-3xl font-semibold text-ink-900">{report.overall}%</p>
            <p className="mt-1 text-sm text-ink-600">{report.band}</p>
          </div>
          <div className="w-full max-w-sm">
            <Progress value={report.overall} label="Weighted across six areas" />
          </div>
        </div>
        <p className="mt-3 rounded-xl border border-warm-400/40 bg-warm-100/60 px-3 py-2 text-xs text-ink-700">
          {report.disclaimer}
        </p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <h2 className="section-title">Where you stand</h2>
          <div className="space-y-3">
            {report.areas.map((area) => (
              <Card key={area.key}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink-900">{area.label}</p>
                  <Badge tone={area.score >= 70 ? "mint" : area.score >= 40 ? "brand" : "warm"}>
                    {area.score}%
                  </Badge>
                </div>
                <div className="mt-2">
                  <Progress value={area.score} tone={area.score >= 70 ? "mint" : "brand"} />
                </div>
                <p className="muted mt-2">{area.detail}</p>
              </Card>
            ))}
          </div>

          <h2 className="section-title pt-2">What to do next</h2>
          <Card>
            <ol className="space-y-2 text-sm text-ink-700">
              {report.nextActions.map((action, index) => (
                <li key={action} className="flex gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                    {index + 1}
                  </span>
                  {action}
                </li>
              ))}
            </ol>
          </Card>

          <h2 className="section-title pt-2">Role preparation plan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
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
            <h2 className="section-title">Skills you already have</h2>
            {report.possessed.length === 0 ? (
              <p className="muted mt-2">
                None at 50+ yet. Rate your skills honestly in Skill Development — the score is a
                coaching tool, not a judgement.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {report.possessed.map((skill) => (
                  <li key={skill.name} className="flex items-center justify-between text-sm">
                    <span className="text-ink-800">{skill.name}</span>
                    <Badge tone="mint">{skill.level}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/skills" className="link mt-3 inline-block text-sm">
              Update skills
            </Link>
          </Card>

          <Card>
            <h2 className="section-title">Skills to improve</h2>
            {report.improve.length === 0 ? (
              <p className="muted mt-2">No gaps found for your target role.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {report.improve.map((skill) => (
                  <li key={skill.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-ink-800">{skill.name}</span>
                      <span className="text-xs text-ink-500">
                        {skill.level} → {skill.target}
                      </span>
                    </div>
                    <Progress value={skill.level} tone="warm" />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="section-title">Internships that fit</h2>
            {internships.length === 0 ? (
              <p className="muted mt-2">Fetch matches on the internship page.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {internships.map((match) => (
                  <li key={match.id}>
                    <p className="text-sm font-medium text-ink-800">{match.opportunity.role}</p>
                    <p className="text-xs text-ink-500">
                      {match.opportunity.company} · {match.score}% match
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <LinkButton href="/internships" variant="secondary" className="mt-3 w-full">
              Open internship discovery
            </LinkButton>
          </Card>
        </aside>
      </div>
    </div>
  );
}
