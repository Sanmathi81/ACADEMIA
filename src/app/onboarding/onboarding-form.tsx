"use client";

import { useActionState } from "react";

import { completeOnboardingAction, type OnboardingState } from "@/app/actions/onboarding";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

type Defaults = {
  department: string;
  degree: string;
  yearOfStudy: number;
  college: string;
  dreamJob: string;
  domain: string;
  skillLevel: string;
  studyHoursPerDay: number;
  preferredStudyTime: string;
  location: string;
  workMode: string;
  interests: string;
};

const DEPARTMENTS = [
  "AI & DS",
  "Computer Science",
  "Information Technology",
  "Electronics & Communication",
  "Electrical & Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Biotechnology",
  "Life Sciences",
  "Medicine / Health Sciences",
  "Commerce & Management",
  "Design",
  "Other",
];

const DOMAINS = [
  "AI & Data Science",
  "Web Development",
  "Mobile Development",
  "Cybersecurity",
  "Biotechnology",
  "Healthcare",
  "Core Engineering",
  "Business & Product",
  "Design",
];

export function OnboardingForm({ defaults }: { defaults: Defaults }) {
  const [state, formAction] = useActionState<OnboardingState, FormData>(
    completeOnboardingAction,
    null,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

      <section className="card space-y-4">
        <h2 className="section-title">Academics</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department" htmlFor="department">
            <select id="department" name="department" defaultValue={defaults.department} className="input" required>
              <option value="">Select your department</option>
              {DEPARTMENTS.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
            {errors.department ? <p className="mt-1 text-xs text-red-600">{errors.department}</p> : null}
          </Field>

          <Field label="Degree" htmlFor="degree">
            <input
              id="degree"
              name="degree"
              className="input"
              defaultValue={defaults.degree}
              placeholder="B.Tech / B.Sc / BCA"
              required
            />
            {errors.degree ? <p className="mt-1 text-xs text-red-600">{errors.degree}</p> : null}
          </Field>

          <Field label="Year of study" htmlFor="yearOfStudy">
            <select
              id="yearOfStudy"
              name="yearOfStudy"
              className="input"
              defaultValue={String(defaults.yearOfStudy)}
            >
              {[1, 2, 3, 4, 5].map((year) => (
                <option key={year} value={year}>
                  Year {year}
                </option>
              ))}
            </select>
            {errors.yearOfStudy ? <p className="mt-1 text-xs text-red-600">{errors.yearOfStudy}</p> : null}
          </Field>

          <Field label="College" htmlFor="college" hint="Optional">
            <input
              id="college"
              name="college"
              className="input"
              defaultValue={defaults.college}
              placeholder="Your institution"
            />
          </Field>
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="section-title">Where you want to go</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dream job" htmlFor="dreamJob" hint="A role title, e.g. AI/ML Engineer">
            <input
              id="dreamJob"
              name="dreamJob"
              className="input"
              defaultValue={defaults.dreamJob}
              placeholder="AI/ML Engineer"
              required
            />
            {errors.dreamJob ? <p className="mt-1 text-xs text-red-600">{errors.dreamJob}</p> : null}
          </Field>

          <Field label="Preferred domain" htmlFor="domain">
            <select id="domain" name="domain" className="input" defaultValue={defaults.domain} required>
              <option value="">Select a domain</option>
              {DOMAINS.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>
            {errors.domain ? <p className="mt-1 text-xs text-red-600">{errors.domain}</p> : null}
          </Field>
        </div>

        <Field label="Interests" htmlFor="interests" hint="Comma separated, e.g. machine learning, hackathons, design">
          <input
            id="interests"
            name="interests"
            className="input"
            defaultValue={defaults.interests}
            placeholder="machine learning, hackathons, data storytelling"
          />
        </Field>
      </section>

      <section className="card space-y-4">
        <h2 className="section-title">How you study</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current skill level" htmlFor="skillLevel">
            <select id="skillLevel" name="skillLevel" className="input" defaultValue={defaults.skillLevel}>
              <option value="beginner">Beginner — starting from the basics</option>
              <option value="intermediate">Intermediate — I have built a few things</option>
              <option value="advanced">Advanced — I want depth and polish</option>
            </select>
          </Field>

          <Field label="Study hours per day" htmlFor="studyHoursPerDay" hint="Be honest — the planner will respect this.">
            <input
              id="studyHoursPerDay"
              name="studyHoursPerDay"
              type="number"
              min={1}
              max={10}
              defaultValue={defaults.studyHoursPerDay}
              className="input"
            />
            {errors.studyHoursPerDay ? (
              <p className="mt-1 text-xs text-red-600">{errors.studyHoursPerDay}</p>
            ) : null}
          </Field>

          <Field label="Best study time" htmlFor="preferredStudyTime">
            <select
              id="preferredStudyTime"
              name="preferredStudyTime"
              className="input"
              defaultValue={defaults.preferredStudyTime}
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
          </Field>

          <Field label="Location" htmlFor="location" hint="Used for internship matching">
            <input
              id="location"
              name="location"
              className="input"
              defaultValue={defaults.location}
              placeholder="Chennai"
            />
          </Field>

          <Field label="Preferred work mode" htmlFor="workMode">
            <select id="workMode" name="workMode" className="input" defaultValue={defaults.workMode}>
              <option value="any">Any</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-500">
          This creates your roadmap, first week of tasks and skill baselines.
        </p>
        <SubmitButton pendingLabel="Building your plan…">Build my plan</SubmitButton>
      </div>
    </form>
  );
}
