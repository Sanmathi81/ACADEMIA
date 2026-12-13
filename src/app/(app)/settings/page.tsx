import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import { deleteStudyBlockAction } from "@/app/actions/planner";
import { replanWeekAction } from "@/app/actions/profile";
import { NotificationPrefsForm, PasswordForm } from "@/components/settings-forms";
import { SubmitButton } from "@/components/submit-button";
import { Card, PageHeading, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parsePrefs } from "@/lib/notification-prefs";
import { formatTime } from "@/lib/utils";

export const metadata = { title: "Settings" };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function SettingsPage() {
  const { user, profile } = await requireProfile();

  const blocks = await prisma.studySchedule.findMany({
    where: { profileId: profile.id },
    orderBy: [{ weekday: "asc" }, { startTime: "asc" }],
  });

  const prefs = parsePrefs(profile.notificationPrefs);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Settings"
        title="Settings"
        description="Notifications, study rhythm, security and account."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <Card>
            <SectionHeading
              title="Notifications and reminders"
              description="Every message is written to be supportive. Turn off anything that adds noise."
            />
            <NotificationPrefsForm prefs={prefs} />
          </Card>

          <Card>
            <SectionHeading
              title="Study rhythm"
              description="The planner only schedules inside these blocks."
            />
            {blocks.length === 0 ? (
              <p className="muted">
                No blocks set — the planner falls back to your preferred study time (
                {profile.preferredStudyTime}). Add blocks on the{" "}
                <Link href="/planner" className="link">
                  planner page
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-1.5">
                {blocks.map((block) => (
                  <li
                    key={block.id}
                    className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2"
                  >
                    <span className="text-sm text-ink-800">
                      {WEEKDAYS[block.weekday - 1]} · {formatTime(block.startTime)}–{formatTime(block.endTime)}
                    </span>
                    <form action={deleteStudyBlockAction}>
                      <input type="hidden" name="blockId" value={block.id} />
                      <button
                        type="submit"
                        className="text-xs text-ink-400 hover:text-red-600"
                        aria-label="Remove study block"
                      >
                        Remove
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <form action={replanWeekAction}>
                <SubmitButton variant="secondary" pendingLabel="Rebuilding…">
                  Rebuild this week&apos;s plan
                </SubmitButton>
              </form>
              <Link href="/planner" className="btn-ghost">
                Open planner
              </Link>
            </div>
          </Card>

          <Card>
            <SectionHeading title="Password" description="Changing it signs out nothing — your session stays valid." />
            <PasswordForm />
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Account</h2>
            <dl className="mt-2 space-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">Email</dt>
                <dd className="text-ink-800">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">Name</dt>
                <dd className="text-ink-800">{user.name}</dd>
              </div>
            </dl>
            <p className="muted mt-3">
              Edit your name and academic details on the{" "}
              <Link href="/profile" className="link">
                profile page
              </Link>
              .
            </p>
            <form action={logoutAction} className="mt-3">
              <SubmitButton variant="secondary" pendingLabel="Signing out…">
                Sign out
              </SubmitButton>
            </form>
          </Card>

          <Card>
            <h2 className="section-title">Your data</h2>
            <p className="muted mt-1">
              Your profile, plan, conversations and progress are stored against your account only.
              Every query in the app is scoped to the signed-in student on the server, so a shared
              browser session is the only way someone else could see your data.
            </p>
            <p className="muted mt-2">
              AI replies are generated by Google Gemini through the server. Your API key never reaches
              the browser.
            </p>
          </Card>

          <Card>
            <h2 className="section-title">Install the app</h2>
            <p className="muted mt-1">
              ACADEMIA is a Progressive Web App: use your browser&apos;s “Add to Home screen” to install
              it. It runs the same backend, database and account as the website — there is no second
              app to maintain.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
