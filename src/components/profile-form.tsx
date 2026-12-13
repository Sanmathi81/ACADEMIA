"use client";

import { useActionState } from "react";

import { updateProfileAction, type ProfileState } from "@/app/actions/profile";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

type Defaults = {
  name: string;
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
  bio: string;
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

export function ProfileForm({ defaults }: { defaults: Defaults }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(updateProfileAction, null);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name">
          <input id="name" name="name" className="input" defaultValue={defaults.name} required />
        </Field>

        <Field label="College" htmlFor="college">
          <input id="college" name="college" className="input" defaultValue={defaults.college} />
        </Field>

        <Field label="Department" htmlFor="department">
          <select id="department" name="department" className="input" defaultValue={defaults.department}>
            <option value="">Select department</option>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Degree" htmlFor="degree">
          <input id="degree" name="degree" className="input" defaultValue={defaults.degree} required />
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
        </Field>

        <Field label="Dream job" htmlFor="dreamJob">
          <input id="dreamJob" name="dreamJob" className="input" defaultValue={defaults.dreamJob} required />
        </Field>

        <Field label="Preferred domain" htmlFor="domain">
          <select id="domain" name="domain" className="input" defaultValue={defaults.domain}>
            <option value="">Select domain</option>
            {DOMAINS.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Current skill level" htmlFor="skillLevel">
          <select id="skillLevel" name="skillLevel" className="input" defaultValue={defaults.skillLevel}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </Field>

        <Field label="Study hours per day" htmlFor="studyHoursPerDay">
          <input
            id="studyHoursPerDay"
            name="studyHoursPerDay"
            type="number"
            min={1}
            max={10}
            className="input"
            defaultValue={defaults.studyHoursPerDay}
          />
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

        <Field label="Location" htmlFor="location">
          <input id="location" name="location" className="input" defaultValue={defaults.location} />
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

      <Field label="Interests" htmlFor="interests" hint="Comma separated. Used for matching and mentor context.">
        <input id="interests" name="interests" className="input" defaultValue={defaults.interests} />
      </Field>

      <Field label="Short bio" htmlFor="bio" hint="Two sentences. This feeds your resume summary.">
        <textarea id="bio" name="bio" rows={3} className="input resize-none" defaultValue={defaults.bio} />
      </Field>

      <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
    </form>
  );
}
