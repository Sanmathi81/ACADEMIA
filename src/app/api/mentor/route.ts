import { NextResponse } from "next/server";
import { z } from "zod";

import { MENTOR_SYSTEM_PROMPT, MODE_PROMPTS, buildStudentContext } from "@/lib/ai/context";
import { buildOfflineGuidance } from "@/lib/ai/fallback";
import { generateText, isAiConfigured, type ChatTurn } from "@/lib/ai/gemini";
import { getProfileOrThrow } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * The AI mentor endpoint. Runs on the server so the Gemini key never reaches
 * the browser, and scopes every read/write to the signed-in student.
 */

const bodySchema = z.object({
  message: z.string().trim().min(1, "Type a message first").max(2000),
  conversationId: z.string().cuid().optional().nullable(),
  mode: z.enum(["mentor", "hackathon", "interview", "project"]).default("mentor"),
});

const HISTORY_LIMIT = 10;

export async function POST(request: Request) {
  let profile;
  try {
    ({ profile } = await getProfileOrThrow());
  } catch {
    return NextResponse.json({ error: "You need to sign in first." }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }

  const { message, mode } = parsed.data;

  // A conversation id is only honoured when it belongs to this student.
  let conversation = parsed.data.conversationId
    ? await prisma.aIConversation.findFirst({
        where: { id: parsed.data.conversationId, profileId: profile.id },
      })
    : null;

  if (!conversation) {
    conversation = await prisma.aIConversation.create({
      data: {
        profileId: profile.id,
        mode,
        title: message.slice(0, 60),
      },
    });
  } else if (conversation.mode !== mode) {
    conversation = await prisma.aIConversation.update({
      where: { id: conversation.id },
      data: { mode },
    });
  }

  const history = await prisma.aIMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
    take: 40,
  });

  const turns: ChatTurn[] = [
    ...history.slice(-HISTORY_LIMIT).map<ChatTurn>((entry) => ({
      role: entry.role === "assistant" ? "assistant" : "user",
      content: entry.content,
    })),
    { role: "user", content: message },
  ];

  await prisma.aIMessage.create({
    data: { conversationId: conversation.id, role: "user", content: message },
  });

  const context = await buildStudentContext(profile);
  const system = [
    MENTOR_SYSTEM_PROMPT,
    MODE_PROMPTS[mode] ?? "",
    "",
    "=== STUDENT CONTEXT (current) ===",
    context,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await generateText({ system, messages: turns });

  if (!result.ok) {
    const fallback = await buildOfflineGuidance(profile, mode, message);
    await prisma.aIMessage.create({
      data: { conversationId: conversation.id, role: "assistant", content: fallback },
    });
    await prisma.aIConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json(
      {
        conversationId: conversation.id,
        reply: fallback,
        aiAvailable: false,
        reason:
          result.reason === "not_configured"
            ? "The Gemini API key is not configured on the server, so the mentor is in scripted mode."
            : "The AI provider could not be reached, so the mentor answered from your saved plan.",
      },
      { status: 200 },
    );
  }

  await prisma.aIMessage.create({
    data: { conversationId: conversation.id, role: "assistant", content: result.text },
  });
  await prisma.aIConversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({
    conversationId: conversation.id,
    reply: result.text,
    aiAvailable: true,
    model: result.model,
  });
}

/** Tells the client whether the mentor is live, without exposing the key. */
export async function GET() {
  return NextResponse.json({ configured: isAiConfigured() });
}
