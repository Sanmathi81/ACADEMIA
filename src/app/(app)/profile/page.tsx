import Link from "next/link";

import { ProfileForm } from "@/components/profile-form";
import { Badge, Card, KeyValue, PageHeading, Progress, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { milestoneSummary } from "@/lib/milestones";
import { buildReadinessReport } from "@/lib/readiness";
import { formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const { user, profile } = await requireProfile();

  const [skills, summary, readiness, projects, goals] = await Promise.all([
    prisma.skill.findMany({ where: { profileId: profile.id }, orderBy: { level: "desc" }, take: 8 }),
    milestoneSummary(profile.id),
    buildReadinessReport(profile),
    prisma.project.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" } }),
    prisma.careerGoal.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" } }),
  ]);

  const interests = parseList(profile.interests);
  const averageSkill = skills.length
    ? Math.round(skills.reduce((sum, skill) => sum + skill.level, 0) / skills.length)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="You"
        title="My Profile"
        description="These details drive your roadmap, planner, matches and mentor context. Keep them current."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <Card>
            <SectionHeading title="Profile details" description="Changes apply to every module immediately." />
            <ProfileForm
              defaults={{
                name: user.name,
                department: profile.department,
                degree: profile.degree,
                yearOfStudy: profile.yearOfStudy,
                college: profile.college,
                dreamJob: profile.dreamJob,
                domain: profile.domain,
                skillLevel: profile.skillLevel,
                studyHoursPerDay: profile.studyHoursPerDay,
                preferredStudyTime: profile.preferredStudyTime,
                location: profile.location,
                workMode: profile.workMode,
                bio: profile.bio,
                interests: interests.join(", "),
              }}
            />
          </Card>

          <Card>
            <SectionHeading title="Projects" description="Evidence you can point at." />
            {projects.length === 0 ? (
              <p className="muted">
                No projects yet. Add them from{" "}
                <Link href="/skills" className="link">
                  Skill Development
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-2">
                {projects.map((project) => (
                  <li key={project.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-800">{project.title}</p>
                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-xs text-brand-600 hover:underline"
                        >
                          Repository ↗
                        </a>
                      ) : (
                        <p className="text-xs text-ink-500">No repository link yet</p>
                      )}
                    </div>
                    <Badge tone={project.status === "completed" ? "mint" : "neutral"}>
                      {project.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{user.name}</p>
                <p className="truncate text-xs text-ink-500">{user.email}</p>
              </div>
            </div>
            <div className="divider" />
            <KeyValue
              items={[
                { label: "Target role", value: profile.dreamJob || "Not set" },
                { label: "Domain", value: profile.domain || "Not set" },
                { label: "Department", value: profile.department || "Not set" },
                { label: "Year", value: profile.yearOfStudy ? `Year ${profile.yearOfStudy}` : "—" },
                { label: "Study hours", value: `${profile.studyHoursPerDay}h / day` },
                { label: "Work mode", value: profile.workMode },
                { label: "Member since", value: formatDate(user.id ? new Date(profile.createdAt) : null) },
              ]}
            />
            {profile.bio ? <p className="muted mt-3">{profile.bio}</p> : null}
          </Card>

          <Card>
            <h2 className="section-title">Snapshot</h2>
            <div className="mt-3 space-y-3">
              <Progress value={summary.percent} label={`Milestones ${summary.completed}/${summary.total}`} />
              <Progress value={readiness.overall} label={`Readiness ${readiness.overall}%`} />
              <Progress value={averageSkill} label={`Average skill level ${averageSkill}`} tone="mint" />
            </div>
            {interests.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {interests.map((interest) => (
                  <Badge key={interest} tone="neutral">
                    {interest}
                  </Badge>
                ))}
              </div>
            ) : null}
          </Card>

          <Card>
            <h2 className="section-title">Career goals</h2>
            {goals.length === 0 ? (
              <p className="muted mt-2">No goals recorded yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {goals.map((goal) => (
                  <li key={goal.id}>
                    <p className="text-sm font-medium text-ink-800">{goal.targetRole}</p>
                    <p className="text-xs text-ink-500">
                      {goal.status} · {formatDate(goal.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/readiness" className="link mt-3 inline-block text-sm">
              See readiness detail
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
