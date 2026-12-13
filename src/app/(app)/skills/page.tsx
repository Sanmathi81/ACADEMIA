import { adjustSkillAction, deleteSkillAction, updateProjectStatusAction } from "@/app/actions/learning";
import { AddProjectForm, AddSkillForm } from "@/components/skill-forms";
import { Badge, Card, EmptyState, PageHeading, Progress, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { detectTrack } from "@/lib/domain";
import { parseList } from "@/lib/utils";

export const metadata = { title: "Skill Development" };

export default async function SkillsPage() {
  const { profile } = await requireProfile();

  const [skills, projects, roadmap] = await Promise.all([
    prisma.skill.findMany({ where: { profileId: profile.id }, orderBy: { level: "desc" } }),
    prisma.project.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" } }),
    prisma.learningRoadmap.findFirst({
      where: { profileId: profile.id, status: "active" },
      orderBy: { createdAt: "desc" },
      include: {
        stages: {
          orderBy: { order: "asc" },
          include: { topics: { orderBy: { order: "asc" } } },
        },
      },
    }),
  ]);

  const track = detectTrack({
    department: profile.department,
    degree: profile.degree,
    domain: profile.domain,
    dreamJob: profile.dreamJob,
    interests: parseList(profile.interests),
  });

  const averageLevel = skills.length
    ? Math.round(skills.reduce((sum, skill) => sum + skill.level, 0) / skills.length)
    : 0;
  const completedProjects = projects.filter((project) => project.status === "completed").length;

  // Practice suggestions come from the roadmap itself, so they stay relevant.
  const nextTopics = (roadmap?.stages ?? [])
    .flatMap((stage) => stage.topics.filter((topic) => topic.status !== "completed"))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Skills"
        title="Skill Development"
        description={`Your ${track.label} track. Levels are your own estimate — assessments and completed topics nudge them up.`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Skills tracked</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{skills.length}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Average level</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{averageLevel}%</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Projects done</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">
            {completedProjects}/{projects.length}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <SectionHeading
            title="Your skills"
            description="Move a level when you have real evidence — a finished project, a passing assessment, a review."
          />

          {skills.length === 0 ? (
            <EmptyState
              title="No skills yet"
              description="Add the skills you already have, or regenerate your roadmap to seed them from your domain."
              icon="◎"
            />
          ) : (
            <ul className="space-y-2.5">
              {skills.map((skill) => (
                <li key={skill.id} className="card-tight">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink-900">{skill.name}</span>
                      <Badge tone="neutral">{skill.category}</Badge>
                      {skill.source === "onboarding" ? <Badge tone="brand">from roadmap</Badge> : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <form action={adjustSkillAction}>
                        <input type="hidden" name="skillId" value={skill.id} />
                        <input type="hidden" name="delta" value={-5} />
                        <button type="submit" className="btn-secondary btn-sm" aria-label={`Lower ${skill.name} by 5`}>
                          −5
                        </button>
                      </form>
                      <form action={adjustSkillAction}>
                        <input type="hidden" name="skillId" value={skill.id} />
                        <input type="hidden" name="delta" value={5} />
                        <button type="submit" className="btn-secondary btn-sm" aria-label={`Raise ${skill.name} by 5`}>
                          +5
                        </button>
                      </form>
                      <form action={deleteSkillAction}>
                        <input type="hidden" name="skillId" value={skill.id} />
                        <button type="submit" className="btn-ghost btn-sm text-ink-400" aria-label={`Remove ${skill.name}`}>
                          ✕
                        </button>
                      </form>
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <Progress
                      value={skill.level}
                      tone={skill.level >= skill.target ? "mint" : "brand"}
                      label={`${skill.level} / target ${skill.target}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Card>
            <h2 className="section-title">Add or update a skill</h2>
            <p className="muted mb-3 mt-1">
              Adding a skill that already exists updates its level instead of duplicating it.
            </p>
            <AddSkillForm />
          </Card>

          <SectionHeading
            title="Projects"
            description="Finished, documented projects are the strongest evidence you can show."
          />

          {projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Start with something small you would actually use. One finished project beats three abandoned ones."
              icon="◇"
            />
          ) : (
            <ul className="space-y-2.5">
              {projects.map((project) => (
                <li key={project.id} className="card-tight">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-900">{project.title}</p>
                      {project.description ? (
                        <p className="muted mt-0.5">{project.description}</p>
                      ) : null}
                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="link mt-1 inline-block text-xs"
                        >
                          Repository ↗
                        </a>
                      ) : null}
                    </div>
                    <form action={updateProjectStatusAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="projectId" value={project.id} />
                      <select
                        name="status"
                        defaultValue={project.status}
                        className="input w-auto px-2 py-1 text-xs"
                        aria-label={`Status of ${project.title}`}
                      >
                        <option value="idea">Idea</option>
                        <option value="building">Building</option>
                        <option value="completed">Completed</option>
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

          <Card>
            <h2 className="section-title">Add a project</h2>
            <div className="mt-3">
              <AddProjectForm />
            </div>
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Practical exercises</h2>
            <p className="muted mt-1">Taken from the next topics in your roadmap.</p>
            {nextTopics.length === 0 ? (
              <p className="muted mt-3">Generate a roadmap to get topic-level exercises.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {nextTopics.map((topic) => (
                  <li key={topic.id} className="rounded-xl border border-ink-100 p-2.5">
                    <p className="text-sm font-medium text-ink-800">{topic.title}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {topic.estHours}h · build a tiny artefact that proves you can use it, then tick it off.
                    </p>
                    {topic.resourceUrl ? (
                      <a
                        href={topic.resourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link mt-1 inline-block text-xs"
                      >
                        Open resource ↗
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="section-title">Mini-project ideas</h2>
            <ul className="mt-2 space-y-2 text-sm text-ink-700">
              <li>· Automate one repetitive task you do weekly.</li>
              <li>· Rebuild a feature you use daily, at small scale.</li>
              <li>· Take a public dataset and answer one specific question.</li>
              <li>· Write a tool that saves a friend an hour.</li>
            </ul>
          </Card>

          <Card className="bg-ink-50">
            <h2 className="section-title">Levels, honestly</h2>
            <p className="muted mt-1">
              Beginner: you can follow a guide. Intermediate: you can build with the docs open.
              Advanced: you can debug what you did not write. Rate yourself by what you can do without
              help, not by what you have watched.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
