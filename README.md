# ACADEMIA — a student growth companion

ACADEMIA turns a student's goal into a plan, and the plan into evidence.

Most students do not lack information — they lack a sequence. ACADEMIA takes a
student's department, target role, current level and available hours, then builds:

- a **staged learning roadmap** that starts where they actually are,
- a **weekly planner** with three focused blocks a day and breaks between them,
- **weekly hackathon** and **monthly internship** discovery from genuine sources,
- an **AI mentor** that reads their profile, roadmap and weak topics before answering,
- **assessments**, a **problem-solving arena**, **milestones** and an honest
  **job-readiness** picture.

> From discovering your potential to proving your skills and achieving your dream
> career — ACADEMIA guides every step.

---

## 1. Quick start

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET and CRON_SECRET
npm run setup                 # prisma generate + db push + seed
npm run dev                   # http://localhost:3000
```

`npm run setup` loads the assessment bank (57 questions) and one demo student:

| Email | Password |
| --- | --- |
| `demo@academia.app` | `Demo1234` |

The demo account is pre-filled with an AI & DS profile, a roadmap, skills,
study blocks and a few planner tasks so every screen has real content.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_PROVIDER` | yes | `sqlite` locally; set to `postgresql` for deployment |
| `DATABASE_URL` | yes | `file:./dev.db` locally, a PostgreSQL URL in production |
| `AUTH_SECRET` | yes | Signs the session JWT (32+ characters) |
| `CRON_SECRET` | yes | Shared secret for the background job endpoints |
| `GEMINI_API_KEY` | no | Enables the live AI mentor; without it the mentor answers from a clearly-labelled scripted guide |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.6-flash` with automatic fallback models |
| `OPPORTUNITY_LIVE_FETCH` | no | `false` disables live opportunity fetching entirely |

Generate the secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 2. Stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4 |
| Backend | Next.js server components, server actions and API route handlers |
| Database | Prisma ORM + SQLite locally, PostgreSQL in production (same schema) |
| Auth | bcrypt password hashing + signed JWT in an httpOnly cookie (`jose`) |
| AI | Google Gemini via server-side `fetch` — the key never reaches the browser |
| Validation | Zod on every form and API payload |
| PWA | `manifest.webmanifest`, service worker, offline screen |

### A note on Prisma's engine

`prisma/schema.prisma` uses `engineType = "client"` with a **driver adapter**
(`@prisma/adapter-better-sqlite3`, see `src/lib/db.ts`). The query compiler runs
in WASM, so there is no native Rust engine to download or compile. That keeps the
app runnable on every platform — including Windows-on-ARM, where the native
Prisma engine has no build.

### Switching to PostgreSQL

```bash
docker compose up -d                       # starts Postgres 16 on :5432
# .env: DATABASE_PROVIDER="postgresql"
# .env: DATABASE_URL="postgresql://academia:academia@localhost:5432/academia?schema=public"
npm run prisma:generate && npm run db:push
```

`scripts/prisma-cli.mjs` generates the PostgreSQL client from the same model
schema; the checked-in schema remains SQLite for local development. The runtime
selects the matching Prisma driver adapter from `DATABASE_PROVIDER`.
`npm run db:seed` is intended for local development and refuses to create the
demo student when `NODE_ENV=production`. PostgreSQL seeding also requires
`ALLOW_DEMO_SEED=true`; never set that flag for a production database.

---

## 3. What is implemented

### Accounts and profile
- Registration, login, logout, onboarding, profile editing, password change.
- Passwords hashed with bcrypt; sessions are httpOnly, `sameSite=lax`, `secure`
  in production, 7-day expiry.
- **Every** student query is scoped by the profile id taken from the verified
  session — never from the URL or a request body. Opening another student's
  hackathon workspace renders the not-found screen.

### AI mentor (`/mentor`)
- Four modes: mentor, hackathon preparation, interview practice, project guidance.
- Each request is built from live data: skills and levels, active roadmap stage,
  pending tasks, recent scores, weak topics, joined hackathons.
- Conversations and messages persist per student; a conversation id is only
  honoured when it belongs to the caller.
- If no API key is configured, replies come from a scripted guide and say so.

### Learning roadmap (`/roadmap`) and skills (`/skills`)
- Roadmaps for 11 domain tracks, generated from the student's role and level;
  topics below their level are hidden so a beginner is not told to "revise deep
  learning".
- Ticking a topic advances the stage, unlocks the next one and nudges the matching
  skill by 3 points.
- Skill tracking with explicit levels, targets, projects and mini-project prompts.

### Smart planner (`/planner`)
- Generates the next seven days from the roadmap, joined hackathons, revision
  spacing and internship preparation — capped at **3 tasks a day** and at the
  student's declared study hours, with breaks between blocks.
- Missed tasks are **moved forward, never marked failed**, with a supportive
  message. The number of times a task moved is shown, not hidden.
- Manual tasks, priorities, date changes, study blocks and monthly career goals.

### Weekly hackathons (`/hackathons`)
- Live from **Devpost's public hackathon API** (the same endpoint devpost.com uses).
- Matched on department/domain, themes, existing skills, beginner-friendliness and
  deadline pressure, with an explicit "why this matches you" sentence.
- Every card links to the original page and labels fields the source does not
  publish as *"Not published by the source"*.
- Joining activates **hackathon preparation mode**: a workspace with a time budget,
  a project record, a submission checklist and a mentor CTA.
- Portals without a verified machine-readable feed (SIH, Unstop, AICTE) are linked
  directly instead of being scraped or guessed.

### Monthly internships (`/internships`)
- Live from **Internshala's public search endpoint** and **Arbeitnow's public job
  API**. Each source is reported separately, with its own success or failure.
- Expired postings are filtered out, not shown as if they were open.
- "Why this internship matches you" plus the skills to improve before applying.
- Marking an application is **your own tracking** — ACADEMIA never submits
  anything and never claims an application was sent.

### Quizzes, arena, milestones, readiness
- Server-graded assessments: correct answers are never shipped to the browser, so
  the page source cannot be read for answers.
- Results include score, per-question explanations, weak topics and what to
  practise next; weak topics feed the mentor context.
- Arena challenges reveal a hint before the answer and record every attempt.
- 14 milestones recalculated from real activity, rewarding consistency and
  improvement rather than only high scores.
- Job readiness across six weighted areas, with an explicit disclaimer that it is
  a preparation signal, not a hiring prediction.

### Notifications
- One calm daily digest, plus event notifications for discoveries, deadlines and
  milestones.
- Seven independent categories and a daily / weekly / off frequency control.

### Mobile and PWA
- One codebase: sidebar on desktop, bottom tab bar on phones, touch-sized targets.
- Installable manifest, service worker (static assets only — student data is
  always fetched live), 192×192 and 512×512 app icons, and an offline screen.
- The installed app uses the same backend, database, auth and profile as the site.

---

## 4. Background jobs

Job endpoints accept `POST` with `x-cron-secret: $CRON_SECRET`. They also accept
authenticated `GET` requests for Vercel Cron
(`Authorization: Bearer $CRON_SECRET`).

| Endpoint | Suggested schedule | What it does |
| --- | --- | --- |
| `/api/jobs/weekly-hackathons` | weekly | Fetch hackathons, rebuild every student's matches, notify |
| `/api/jobs/monthly-internships` | monthly | Fetch internships, rebuild matches, notify |
| `/api/jobs/weekly-replan` | weekly | Move missed tasks forward, rebuild the next 7 days |
| `/api/jobs/daily-reminders` | daily | One digest per student, honouring their preferences |

```bash
curl -X POST http://localhost:3000/api/jobs/weekly-hackathons \
  -H "x-cron-secret: $CRON_SECRET"
```

`vercel.json` schedules all four jobs in UTC. Vercel sends the `CRON_SECRET`
environment variable as a bearer token; other schedulers can continue using the
`x-cron-secret` header.

---

## 5. Verification

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript, no emit
npm run build       # production build (also runs prisma generate)
npm run verify      # end-to-end smoke test (needs the server running)
node scripts/check-planner.mjs   # planner engine behaviour
```

`scripts/smoke-app.mjs` signs a session for the demo student and asserts against
the real server: every page returns 200 with its expected content, an
unauthenticated request is redirected to `/login`, an unknown workspace is
refused, the mentor endpoint persists both messages, quiz grading works, job
endpoints reject a missing secret, and live opportunity rows exist in the
database.

Current result: **27/27 checks pass**, with 27 hackathons fetched from Devpost and
18 internships from Arbeitnow at the time of writing.

---

## 6. Project structure

```
prisma/
  schema.prisma          20+ models, normalised, cascade deletes
  seed.ts                question bank + demo student (no fake opportunities)
  data/questions.ts      57 assessment and arena questions with hints
src/
  app/
    (auth)/              login, register
    (app)/               authenticated shell + 15 pages
    onboarding/          profile setup
    api/mentor           AI mentor endpoint
    api/quiz/submit      server-side grading
    api/jobs/*           scheduled jobs
    actions/             server actions: auth, onboarding, planner, learning,
                         quiz, opportunities, profile, notifications
  components/            UI primitives, shell, chat, quiz runner, arena, forms
  lib/
    auth.ts              sessions, password hashing, requireProfile
    db.ts                Prisma client + driver adapter
    domain.ts            tracks, keyword matching
    roadmaps.ts          roadmap content for 11 tracks
    planner.ts           scheduling and rescheduling engine
    matching.ts          explainable recommendation engine
    readiness.ts         readiness scoring and role preparation plans
    milestones.ts        milestone definitions and recalculation
    sources/             Devpost, Internshala, Arbeitnow adapters
    ai/                  Gemini client, mentor context, offline fallback
scripts/                 verification scripts
```

---

## 7. Honesty rules baked into the code

These are requirements, not aspirations:

1. **No invented opportunities.** Listings only enter the database through a
   source adapter. There is no seed data for hackathons or internships.
2. **Unavailable means unavailable.** When a source fails, the page says which
   source failed and why, then links to the official portal.
3. **No fabricated fields.** A deadline or eligibility the source does not publish
   is shown as "Not published by the source", never filled in.
4. **No silent AI.** Without a key, the mentor states it is scripted.
5. **No employment promises.** The readiness score is labelled as a preparation
   signal everywhere it appears.
6. **No fake submissions.** "I applied" records the student's own action; the app
   never claims to have applied or submitted anything.

---

## 8. Deployment

**Vercel + PostgreSQL**

1. Provision a PostgreSQL database and connect it to the Vercel project.
2. Set `DATABASE_PROVIDER=postgresql`, `DATABASE_URL`, `AUTH_SECRET`, and
   `CRON_SECRET` in Vercel project settings. Add `GEMINI_API_KEY` if live AI
   mentor responses are desired. Never commit these values.
3. Before the first deployment, apply the schema with
   `DATABASE_PROVIDER=postgresql npm run db:push` using the production database
   URL. The build generates the PostgreSQL Prisma client automatically.
4. Do not run `npm run db:seed` against production; registration creates student
   accounts, and the seed is only for local development.
5. Deploy with the default `npm run build` command. The four cron schedules are
   defined in `vercel.json` (UTC); Vercel authenticates them with `CRON_SECRET`.

**Notes for production**

- `AUTH_SECRET` must be long and unique; rotating it signs everyone out.
- Cookies are `secure` in production, so serve over HTTPS.
- The 192×192 and 512×512 PNG app icons are included in `public/icons/` and used
  by the installable app manifest.
- SQLite is supported for local development. Use PostgreSQL for production and
  serverless deployment; Vercel's filesystem is not persistent storage.

---

## 9. Known limitations

- **Internshala** occasionally serves only expired listings to non-browser clients.
  Those are filtered out, and the page then shows the honest empty state rather
  than stale data. Arbeitnow usually fills the gap.
- **Arbeitnow** is a global job board: its postings are real but often on-site in
  Europe, so they are ranked down for students who prefer remote or local work.
- **Email and web-push delivery** are represented by the in-app notification
  centre. Wiring a provider (Resend, SendGrid, web-push) is a small addition —
  the notification records and preferences already exist.
- The **resume** module is a checklist, not a generator: a student should be able
  to defend every line on their resume.
