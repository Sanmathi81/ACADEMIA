"use client";

import { useActionState } from "react";

import {
  changePasswordAction,
  updateNotificationPrefsAction,
  type ProfileState,
} from "@/app/actions/profile";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";
import {
  NOTIFICATION_KEYS,
  NOTIFICATION_LABELS,
  type NotificationPrefs,
} from "@/lib/notification-prefs";

export function NotificationPrefsForm({ prefs }: { prefs: NotificationPrefs }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(
    updateNotificationPrefsAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="space-y-2">
        {NOTIFICATION_KEYS.map((key) => (
          <label
            key={key}
            className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-ink-200 px-3 py-2.5 hover:bg-ink-50"
          >
            <span>
              <span className="block text-sm font-medium text-ink-900">{NOTIFICATION_LABELS[key].label}</span>
              <span className="block text-xs text-ink-500">{NOTIFICATION_LABELS[key].hint}</span>
            </span>
            <input
              type="checkbox"
              name={key}
              defaultChecked={prefs[key]}
              className="mt-1 h-4 w-4 rounded border-ink-300 text-brand-600"
            />
          </label>
        ))}
      </div>

      <Field label="How often should reminders arrive?" htmlFor="frequency">
        <select id="frequency" name="frequency" className="input" defaultValue={prefs.frequency}>
          <option value="daily">Daily — a short nudge each day</option>
          <option value="weekly">Weekly — one summary a week</option>
          <option value="off">Off — nothing unless I ask</option>
        </select>
      </Field>

      <SubmitButton pendingLabel="Saving…">Save preferences</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction] = useActionState<ProfileState, FormData>(changePasswordAction, null);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <Field label="Current password" htmlFor="current">
        <input
          id="current"
          name="current"
          type="password"
          autoComplete="current-password"
          className="input"
          required
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="New password" htmlFor="next">
          <input
            id="next"
            name="next"
            type="password"
            autoComplete="new-password"
            className="input"
            required
          />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm">
          <input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            className="input"
            required
          />
        </Field>
      </div>

      <SubmitButton variant="secondary" pendingLabel="Updating…">
        Change password
      </SubmitButton>
    </form>
  );
}
