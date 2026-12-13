"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

export default function LoginPage() {
  const [state, formAction] = useActionState<AuthState, FormData>(loginAction, null);

  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-ink-900">Welcome back</h1>
        <p className="muted mt-1">Your roadmap, planner and matches are where you left them.</p>

        <form action={formAction} className="mt-6 space-y-4" noValidate>
          {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

          <Field label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              placeholder="you@college.edu"
            />
          </Field>

          <Field label="Password" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              placeholder="Your password"
            />
          </Field>

          <SubmitButton pendingLabel="Signing in…" className="w-full">
            Sign in
          </SubmitButton>
        </form>

        <p className="muted mt-5 text-center">
          New here?{" "}
          <Link href="/register" className="link">
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-ink-200 bg-white/70 px-4 py-3 text-xs text-ink-500">
        <p className="font-semibold text-ink-700">Demo account</p>
        <p className="mt-0.5">
          demo@academia.app · Demo1234 — seeded with a sample AI &amp; DS profile so you can look
          around immediately.
        </p>
      </div>
    </div>
  );
}
