"use client";

import { useActionState } from "react";

import { addTaskAction, addStudyBlockAction, type PlannerState } from "@/app/actions/planner";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field } from "@/components/ui";

export function AddTaskForm({ defaultDate }: { defaultDate: string }) {
  const [state, formAction] = useActionState<PlannerState, FormData>(addTaskAction, null);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="info">{state.message}</Alert> : null}

      <Field label="Task" htmlFor="task-title">
        <input id="task-title" name="title" className="input" placeholder="Finish the pandas chapter" required />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date" htmlFor="task-date">
          <input id="task-date" name="date" type="date" defaultValue={defaultDate} className="input" required />
        </Field>

        <Field label="Duration (minutes)" htmlFor="task-duration">
          <input
            id="task-duration"
            name="durationMin"
            type="number"
            min={10}
            max={240}
            step={5}
            defaultValue={45}
            className="input"
          />
        </Field>

        <Field label="Category" htmlFor="task-category">
          <select id="task-category" name="category" className="input" defaultValue="learning">
            <option value="learning">Learning</option>
            <option value="revision">Revision</option>
            <option value="project">Project</option>
            <option value="hackathon">Hackathon</option>
            <option value="internship">Internship</option>
            <option value="exam">Exam</option>
            <option value="break">Break</option>
            <option value="personal">Personal</option>
          </select>
        </Field>

        <Field label="Priority" htmlFor="task-priority">
          <select id="task-priority" name="priority" className="input" defaultValue="medium">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </Field>
      </div>

      <Field label="Notes" htmlFor="task-description">
        <textarea
          id="task-description"
          name="description"
          rows={2}
          className="input resize-none"
          placeholder="What exactly will you do in this block?"
        />
      </Field>

      <SubmitButton pendingLabel="Adding…">Add to my plan</SubmitButton>
    </form>
  );
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function AddStudyBlockForm() {
  const [state, formAction] = useActionState<PlannerState, FormData>(addStudyBlockAction, null);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.message ? <Alert tone="success">{state.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Day" htmlFor="block-weekday">
          <select id="block-weekday" name="weekday" className="input" defaultValue="1">
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index + 1}>
                {day}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From" htmlFor="block-start">
          <input id="block-start" name="startTime" type="time" defaultValue="18:00" className="input" required />
        </Field>

        <Field label="To" htmlFor="block-end">
          <input id="block-end" name="endTime" type="time" defaultValue="20:00" className="input" required />
        </Field>
      </div>

      <SubmitButton variant="secondary" pendingLabel="Saving…">
        Add study block
      </SubmitButton>
    </form>
  );
}
