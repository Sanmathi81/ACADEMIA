"use client";

import { useActionState } from "react";

import { addSkillAction, saveProjectAction, type ActionState } from "@/app/actions/learning";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

export function AddSkillForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(addSkillAction, null);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Skill" htmlFor="skill-name">
          <input id="skill-name" name="name" className="input" placeholder="e.g. PyTorch" required />
        </Field>

        <Field label="Category" htmlFor="skill-category">
          <select id="skill-category" name="category" className="input" defaultValue="technical">
            <option value="technical">Technical</option>
            <option value="aptitude">Aptitude</option>
            <option value="soft">Soft skill</option>
          </select>
        </Field>

        <Field label="Current level (0–100)" htmlFor="skill-level">
          <input
            id="skill-level"
            name="level"
            type="number"
            min={0}
            max={100}
            defaultValue={20}
            className="input"
          />
        </Field>

        <Field label="Target level" htmlFor="skill-target">
          <input
            id="skill-target"
            name="target"
            type="number"
            min={1}
            max={100}
            defaultValue={70}
            className="input"
          />
        </Field>
      </div>

      <SubmitButton pendingLabel="Saving…">Add skill</SubmitButton>
    </form>
  );
}

export function AddProjectForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(saveProjectAction, null);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Project name" htmlFor="project-title">
          <input id="project-title" name="title" className="input" placeholder="Canteen wait-time predictor" required />
        </Field>

        <Field label="Status" htmlFor="project-status">
          <select id="project-status" name="status" className="input" defaultValue="idea">
            <option value="idea">Idea</option>
            <option value="building">Building</option>
            <option value="completed">Completed</option>
          </select>
        </Field>
      </div>

      <Field label="What it does" htmlFor="project-description">
        <textarea
          id="project-description"
          name="description"
          rows={2}
          className="input resize-none"
          placeholder="One sentence: the problem and how it solves it."
        />
      </Field>

      <Field label="Repository URL" htmlFor="project-repo" hint="Optional, but a link makes it verifiable.">
        <input
          id="project-repo"
          name="repoUrl"
          type="url"
          className="input"
          placeholder="https://github.com/you/project"
        />
      </Field>

      <SubmitButton variant="secondary" pendingLabel="Saving…">
        Add project
      </SubmitButton>
    </form>
  );
}
