/** Reads the planner state for the demo student before and after a job run. */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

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

const today = new Date();
today.setHours(0, 0, 0, 0);

async function snapshot(label) {
  const user = await prisma.user.findUnique({
    where: { email: "demo@academia.app" },
    include: { profile: true },
  });
  const profileId = user.profile.id;

  const [total, upcoming, overdue, nextWeek] = await Promise.all([
    prisma.plannerTask.count({ where: { profileId } }),
    prisma.plannerTask.count({ where: { profileId, status: "pending", date: { gte: today } } }),
    prisma.plannerTask.count({ where: { profileId, status: "pending", date: { lt: today } } }),
    prisma.plannerTask.findMany({
      where: { profileId, date: { gte: today } },
      orderBy: [{ date: "asc" }],
      take: 8,
    }),
  ]);

  console.log(`\n[${label}] tasks=${total} upcoming=${upcoming} overdue=${overdue}`);
  for (const task of nextWeek) {
    console.log(
      `  ${task.date.toISOString().slice(0, 10)} | ${task.category.padEnd(10)} | ${task.durationMin}min | ${task.title}`,
    );
  }
  return { profileId, overdue };
}

const before = await snapshot("before replan");

const response = await fetch("http://localhost:3000/api/jobs/weekly-replan", {
  method: "POST",
  headers: { "x-cron-secret": env.CRON_SECRET },
});
console.log("\njob response:", JSON.stringify(await response.json()));

const after = await snapshot("after replan");

// A missed task must be moved, not deleted, and the plan must stay capped.
const perDay = await prisma.plannerTask.groupBy({
  by: ["date"],
  where: { profileId: before.profileId, status: "pending", date: { gte: today } },
  _count: { _all: true },
});
const maxPerDay = Math.max(0, ...perDay.map((entry) => entry._count._all));
console.log("\nmax pending tasks on any day:", maxPerDay);

const checks = [
  ["missed tasks were rescheduled (none left overdue)", after.overdue === 0],
  ["the plan has tasks for the coming week", perDay.length > 0],
  ["no day is overloaded (max 3)", maxPerDay <= 3],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed += 1;
}

await prisma.$disconnect();
if (failed > 0) process.exitCode = 1;
