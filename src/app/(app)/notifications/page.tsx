import Link from "next/link";

import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notifications";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, PageHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parsePrefs } from "@/lib/notification-prefs";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Notifications" };

const TYPE_LABELS: Record<string, string> = {
  planner: "Plan",
  deadline: "Deadline",
  hackathon: "Hackathon",
  internship: "Internship",
  milestone: "Milestone",
  quiz: "Assessment",
  career: "Career",
};

export default async function NotificationsPage() {
  const { user, profile } = await requireProfile();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: [{ readAt: "asc" }, { createdAt: "desc" }],
    take: 60,
  });

  const prefs = parsePrefs(profile.notificationPrefs);
  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Inbox"
        title="Notifications"
        description="Reminders about your plan, deadlines and opportunities. Written to be useful, not alarming."
        action={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <SubmitButton variant="secondary" pendingLabel="Marking…">
                Mark all read
              </SubmitButton>
            </form>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Badge tone={unread > 0 ? "brand" : "neutral"}>{unread} unread</Badge>
        <Badge tone="neutral">Delivery: {prefs.frequency}</Badge>
        <span>
          Change what arrives in{" "}
          <Link href="/settings" className="link">
            Settings
          </Link>
          .
        </span>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          description="You will get a note when your plan is ready, when a deadline is close, and when new opportunities match your profile."
          icon="◔"
        />
      ) : (
        <ul className="space-y-2.5">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={`card-tight ${notification.readAt ? "opacity-70" : "border-brand-200"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={notification.readAt ? "neutral" : "brand"}>
                      {TYPE_LABELS[notification.type] ?? notification.type}
                    </Badge>
                    <p className="text-sm font-semibold text-ink-900">{notification.title}</p>
                  </div>
                  {notification.body ? (
                    <p className="muted mt-1">{notification.body}</p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-ink-500">{formatDate(notification.createdAt)}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {notification.href ? (
                    <Link href={notification.href} className="btn-secondary btn-sm">
                      Open
                    </Link>
                  ) : null}
                  {!notification.readAt ? (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="notificationId" value={notification.id} />
                      <button type="submit" className="btn-ghost btn-sm">
                        Mark read
                      </button>
                    </form>
                  ) : null}
                  <form action={deleteNotificationAction}>
                    <input type="hidden" name="notificationId" value={notification.id} />
                    <button
                      type="submit"
                      className="btn-ghost btn-sm text-ink-400"
                      aria-label={`Delete ${notification.title}`}
                    >
                      ✕
                    </button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Card className="bg-ink-50">
        <h2 className="section-title">What triggers a notification</h2>
        <ul className="muted mt-2 space-y-1.5">
          <li>· A new weekly hackathon discovery, and your monthly internship matches.</li>
          <li>· A deadline approaching for something you joined or saved.</li>
          <li>· A milestone reached, or the next one getting close.</li>
          <li>· A missed task being rescheduled — always phrased as a plan change.</li>
        </ul>
      </Card>
    </div>
  );
}
