"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{message}</p>;
}

export default function RegisterPage() {
  const [state, formAction] = useActionState<AuthState, FormData>(registerAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-ink-900">Create your account</h1>
        <p className="muted mt-1">
          One profile powers everything: mentor, roadmap, planner and matches.
        </p>

        <form action={formAction} className="mt-6 space-y-4" noValidate>
          {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

          <Field label="Full name" htmlFor="name">
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              className="input"
              placeholder="Sanmathi"
              aria-invalid={Boolean(errors.name)}
            />
            <FieldError message={errors.name} />
          </Field>

          <Field label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              placeholder="you@college.edu"
              aria-invalid={Boolean(errors.email)}
            />
            <FieldError message={errors.email} />
          </Field>

          <Field label="Password" htmlFor="password" hint="At least 8 characters, with a letter and a number.">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              className="input"
              placeholder="Create a password"
              aria-invalid={Boolean(errors.password)}
            />
            <FieldError message={errors.password} />
          </Field>

          <Field label="Confirm password" htmlFor="confirm">
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
              className="input"
              placeholder="Repeat your password"
              aria-invalid={Boolean(errors.confirm)}
            />
            <FieldError message={errors.confirm} />
          </Field>

          <SubmitButton pendingLabel="Creating account…" className="w-full">
            Create account
          </SubmitButton>
        </form>

        <p className="muted mt-5 text-center">
          Already have an account?{" "}
          <Link href="/login" className="link">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
