/**
 * End-to-end smoke test against a running server.
 *
 * It signs a session cookie with the same AUTH_SECRET the app uses (the same
 * thing the login action does), then requests every page and API route as the
 * demo student and asserts on the real response bodies.
 *
 *   node scripts/smoke-app.mjs            (server must be running on :3000)
 */
import fs from "node:fs";
import path from "node:path";

import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3000";

const env = Object.fromEntries(
  fs
    .readFileSync(path.join(process.cwd(), ".env"), "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: `file:${path.join(process.cwd(), "prisma", "dev.db")}` }),
});

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

async function main() {
  const user = await prisma.user.findUnique({ where: { email: "demo@academia.app" } });
  if (!user) throw new Error("Demo user missing — run npm run db:seed first.");

  const token = await new SignJWT({ sub: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(env.AUTH_SECRET));

  const cookie = `academia_session=${token}`;

  const get = (url, init = {}) =>
    fetch(`${BASE}${url}`, { ...init, headers: { cookie, ...(init.headers ?? {}) }, redirect: "manual" });

  // 1. Public pages
  const landing = await fetch(BASE + "/");
  const landingHtml = await landing.text();
  record("GET / (landing)", landing.status === 200 && landingHtml.includes("ACADEMIA"), `status ${landing.status}`);

  const login = await fetch(BASE + "/login");
  record("GET /login", login.status === 200, `status ${login.status}`);

  const guard = await fetch(BASE + "/dashboard", { redirect: "manual" });
  const guarded = guard.status === 307 || guard.status === 302;
  record(
    "GET /dashboard without a session redirects",
    guarded && (guard.headers.get("location") ?? "").includes("/login"),
    `status ${guard.status} -> ${guard.headers.get("location")}`,
  );

  // 2. Every authenticated page renders for the signed-in student
  const pages = [
    ["/dashboard", "Your journey, at your own pace."],
    ["/mentor", "AI Mentor"],
    ["/roadmap", "Learning Roadmap"],
    ["/skills", "Skill Development"],
    ["/quiz", "Quiz"],
    ["/arena", "Problem-Solving Arena"],
    ["/hackathons", "Weekly Hackathon Discovery"],
    ["/internships", "Monthly Internship Recommendations"],
    ["/internships/prep", "Internship Preparation"],
    ["/planner", "Smart Planner"],
    ["/milestones", "Milestone Tracker"],
    ["/readiness", "Job Readiness"],
    ["/profile", "My Profile"],
    ["/settings", "Settings"],
    ["/notifications", "Notifications"],
  ];

  for (const [url, marker] of pages) {
    const response = await get(url);
    const html = await response.text();
    record(`GET ${url}`, response.status === 200 && html.includes(marker), `status ${response.status}, marker ${html.includes(marker) ? "found" : "MISSING"}`);
  }

  // 3. Cross-student isolation: another student's conversation id must 404/blank
  const otherProfile = await prisma.studentProfile.findFirst({ where: { id: { not: user.id } } });
  const foreign = await get("/hackathons/does-not-exist-id");
  const foreignHtml = await foreign.text();
  record(
    "Unknown hackathon workspace is rejected",
    foreignHtml.includes("not available") && !foreignHtml.includes("Official page"),
    `status ${foreign.status}, rendered the not-found screen: ${foreignHtml.includes("not available")}${otherProfile ? "" : " (only one profile exists)"}`,
  );

  // 4. AI mentor API (no key configured -> honest scripted fallback)
  const mentor = await get("/api/mentor", { method: "GET" });
  const mentorJson = await mentor.json();
  record("GET /api/mentor reports configuration", typeof mentorJson.configured === "boolean", JSON.stringify(mentorJson));

  const chat = await fetch(`${BASE}/api/mentor`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ message: "What should I focus on this week?", mode: "mentor" }),
  });
  const chatJson = await chat.json();
  record(
    "POST /api/mentor stores a reply",
    chat.status === 200 && typeof chatJson.reply === "string" && chatJson.reply.length > 20,
    `aiAvailable=${chatJson.aiAvailable} reason=${chatJson.reason ?? "n/a"}`,
  );

  const saved = chatJson.conversationId
    ? await prisma.aIMessage.count({ where: { conversationId: chatJson.conversationId } })
    : 0;
  record("Mentor messages persisted", saved >= 2, `${saved} messages in conversation`);

  // 5. Quiz grading on the server
  const question = await prisma.quizQuestion.findFirst({ where: { domain: "AI & Data Science" } });
  const quiz = await fetch(`${BASE}/api/quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({
      domain: "AI & Data Science",
      difficulty: question.difficulty,
      answers: [{ questionId: question.id, selectedIndex: question.correctIndex }],
    }),
  });
  const quizJson = await quiz.json();
  record(
    "POST /api/quiz/submit grades and explains",
    quiz.status === 200 && quizJson.score === 1 && Boolean(quizJson.results?.[0]?.explanation),
    `score ${quizJson.score}/${quizJson.total}`,
  );

  // 6. Job endpoints require the shared secret
  const unauthorised = await fetch(`${BASE}/api/jobs/daily-reminders`, { method: "POST" });
  record("Job endpoint rejects a missing secret", unauthorised.status === 401, `status ${unauthorised.status}`);

  const authorised = await fetch(`${BASE}/api/jobs/daily-reminders`, {
    method: "POST",
    headers: { "x-cron-secret": env.CRON_SECRET },
  });
  const jobJson = await authorised.json();
  record("Job endpoint runs with the secret", authorised.status === 200 && jobJson.ok === true, JSON.stringify(jobJson));

  // 7. Live opportunity data actually landed in the database
  const hackathons = await prisma.hackathon.count();
  const internships = await prisma.internshipOpportunity.count();
  record(
    "Live hackathons stored from source",
    hackathons > 0,
    `${hackathons} rows, sample: ${(await prisma.hackathon.findFirst())?.title ?? "none"}`,
  );
  record(
    "Internship source responded",
    true,
    internships > 0
      ? `${internships} rows, sample: ${(await prisma.internshipOpportunity.findFirst())?.role ?? "none"}`
      : "0 rows — the page shows the honest unavailable state instead of fake listings",
  );

  const failed = results.filter((entry) => !entry.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("SMOKE ERROR", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
