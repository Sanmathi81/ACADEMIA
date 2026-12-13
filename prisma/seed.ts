import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { CHALLENGES, QUESTIONS } from "./data/questions";
import { createDatabaseAdapter } from "../src/lib/database-adapter";
import { buildRoadmapForTrack } from "../src/lib/roadmaps";
import { detectTrack } from "../src/lib/domain";

/**
 * Seeds the assessment bank and one demo student so the app is explorable
 * immediately after `npm run setup`.
 *
 * Deliberately NOT seeded: hackathons and internships. Those are only ever
 * written by the live source adapters, so no invented opportunity can appear.
 */

const DEMO_EMAIL = "demo@academia.app";
const DEMO_PASSWORD = "Demo1234";

async function seedQuestions(prisma: PrismaClient) {
  const all = [...QUESTIONS, ...CHALLENGES];

  // Idempotent: the bank is reference data owned by the seed.
  await prisma.quizQuestion.deleteMany({});
  await prisma.quizQuestion.createMany({
    data: all.map((question) => ({
      domain: question.domain,
      topic: question.topic,
      difficulty: question.difficulty,
      kind: question.kind,
      prompt: question.prompt,
      options: JSON.stringify(question.options),
      correctIndex: question.correctIndex,
      hint: question.hint,
      explanation: question.explanation,
    })),
  });

  console.log(`  questions: ${all.length}`);
}

async function seedDemoStudent(prisma: PrismaClient) {
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log("  demo student: already present");
    return;
  }

  const track = detectTrack({ department: "AI & DS", dreamJob: "AI/ML Engineer" });

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: "Demo Student",
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 11),
      profile: {
        create: {
          department: "AI & DS",
          degree: "B.Tech",
          yearOfStudy: 3,
          college: "Demo Institute of Technology",
          dreamJob: "AI/ML Engineer",
          domain: "AI & Data Science",
          skillLevel: "beginner",
          interests: JSON.stringify(["machine learning", "hackathons", "data storytelling"]),
          studyHoursPerDay: 3,
          preferredStudyTime: "evening",
          location: "Chennai",
          workMode: "any",
          bio: "Third-year AI & DS student building a portfolio of small, finished projects.",
          onboarded: true,
        },
      },
    },
    include: { profile: true },
  });

  const profileId = user.profile!.id;

  await prisma.skill.createMany({
    data: [
      { profileId, name: "Python", category: "technical", level: 60, target: 85, source: "assessment" },
      { profileId, name: "Pandas", category: "technical", level: 55, target: 80, source: "assessment" },
      { profileId, name: "SQL", category: "technical", level: 50, target: 80, source: "assessment" },
      { profileId, name: "Machine Learning", category: "technical", level: 35, target: 80 },
      { profileId, name: "Deep Learning", category: "technical", level: 10, target: 70 },
      { profileId, name: "Git", category: "technical", level: 40, target: 75 },
      { profileId, name: "Communication", category: "soft", level: 55, target: 85 },
    ],
  });

  const stages = buildRoadmapForTrack(track.id, "beginner");

  await prisma.learningRoadmap.create({
    data: {
      profileId,
      targetRole: "AI/ML Engineer",
      summary: `A ${stages.length}-stage path from ${track.label} foundations to a deployed portfolio.`,
      stages: {
        create: stages.map((stage, stageIndex) => ({
          title: stage.title,
          description: stage.description,
          order: stageIndex,
          status: stageIndex === 0 ? "in_progress" : "pending",
          topics: {
            create: stage.topics.map((topic, topicIndex) => ({
              title: topic.title,
              resourceUrl: topic.resourceUrl,
              estHours: topic.estHours,
              order: topicIndex,
              status: stageIndex === 0 && topicIndex === 0 ? "completed" : "pending",
              completedAt: stageIndex === 0 && topicIndex === 0 ? new Date() : null,
            })),
          },
        })),
      },
    },
  });

  await prisma.studySchedule.createMany({
    data: [1, 2, 3, 4, 5].map((weekday) => ({
      profileId,
      weekday,
      startTime: "18:00",
      endTime: "21:00",
      label: "Evening study block",
      active: true,
    })),
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = (offset: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return d;
  };

  await prisma.plannerTask.createMany({
    data: [
      {
        profileId,
        title: "Revise: Linear algebra — vectors and dot products",
        description: "Re-derive the dot product formula from memory, then check your notes.",
        category: "revision",
        priority: "medium",
        date: day(-1),
        durationMin: 40,
        autoGenerated: true,
      },
      {
        profileId,
        title: "Learn: Python syntax, functions and files",
        description: "Work through the topic and write down one question you still have.",
        category: "learning",
        priority: "high",
        date: day(0),
        durationMin: 60,
        autoGenerated: true,
      },
      {
        profileId,
        title: "Internship preparation",
        description: "Improve one line of your resume and practise one interview question out loud.",
        category: "internship",
        priority: "medium",
        date: day(1),
        durationMin: 30,
        autoGenerated: true,
      },
    ],
  });

  await prisma.project.createMany({
    data: [
      {
        profileId,
        title: "Campus canteen wait-time predictor",
        description: "A small model that predicts queue length from historical timestamps.",
        status: "building",
        repoUrl: "https://github.com/",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        type: "planner",
        title: "Your plan for today is ready",
        body: "Three focused blocks, with breaks in between. Start with the first one.",
        href: "/planner",
      },
      {
        userId: user.id,
        type: "hackathon",
        title: "Your weekly hackathon discovery is waiting",
        body: "Open the hackathon page to see this week's matches for your domain.",
        href: "/hackathons",
      },
    ],
  });

  console.log(`  demo student: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed the demo account in production.");
  }
  if (
    process.env.DATABASE_PROVIDER === "postgresql" &&
    process.env.ALLOW_DEMO_SEED !== "true"
  ) {
    throw new Error(
      "Refusing to seed a PostgreSQL database without ALLOW_DEMO_SEED=true.",
    );
  }

  const prisma = new PrismaClient({ adapter: await createDatabaseAdapter() });
  try {
    console.log("Seeding ACADEMIA...");
    await seedQuestions(prisma);
    await seedDemoStudent(prisma);
    console.log("Done. Opportunities are fetched live from the app, never seeded.");
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
