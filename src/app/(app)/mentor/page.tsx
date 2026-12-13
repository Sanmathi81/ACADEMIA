import Link from "next/link";

import { MentorChat } from "@/components/mentor-chat";
import { Badge, Card, PageHeading } from "@/components/ui";
import { isAiConfigured } from "@/lib/ai/gemini";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "AI Mentor" };

export default async function MentorPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; mode?: string; prompt?: string }>;
}) {
  const { profile } = await requireProfile();
  const params = await searchParams;

  const [conversations, joined] = await Promise.all([
    prisma.aIConversation.findMany({
      where: { profileId: profile.id },
      orderBy: { updatedAt: "desc" },
      take: 12,
      include: { _count: { select: { messages: true } } },
    }),
    prisma.hackathonMatch.findMany({
      where: { profileId: profile.id, status: "joined" },
      include: { hackathon: true },
    }),
  ]);

  // A conversation id is only used when it belongs to this student.
  const selected = params.c
    ? conversations.find((conversation) => conversation.id === params.c)
    : params.prompt
      ? undefined
      : conversations[0];

  const messages = selected
    ? await prisma.aIMessage.findMany({
        where: { conversationId: selected.id },
        orderBy: { createdAt: "asc" },
      })
    : [];

  const mode =
    params.mode === "hackathon" || params.mode === "interview" || params.mode === "project"
      ? params.mode
      : (selected?.mode ?? "mentor");

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Mentor"
        title="AI Mentor"
        description="Your profile, roadmap stage, open tasks and weak topics are sent with every message, so the advice is about your plan — not generic tips."
        action={
          joined.length > 0 ? (
            <Link href="/mentor?mode=hackathon" className="btn-secondary">
              Hackathon prep mode
            </Link>
          ) : null
        }
      />

      {joined.length > 0 ? (
        <Card className="border-warm-400/40 bg-warm-100/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-warm-600">
                Hackathon preparation mode is available
              </p>
              <p className="mt-0.5 text-sm text-ink-700">
                You joined <strong>{joined[0].hackathon.title}</strong>. Switch the mode to plan the
                timeline, cut scope and rehearse the demo.
              </p>
            </div>
            <Link href="/mentor?mode=hackathon" className="btn-secondary btn-sm">
              Plan it
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
        <div>
          <MentorChat
            key={`${selected?.id ?? "new"}-${mode}-${params.prompt ?? ""}`}
            conversationId={selected?.id ?? null}
            initialMessages={messages.map((message) => ({
              role: message.role === "assistant" ? "assistant" : "user",
              content: message.content,
            }))}
            initialMode={mode}
            initialPrompt={params.prompt}
            aiConfigured={isAiConfigured()}
            studentName={profile.dreamJob ? profile.dreamJob : "there"}
          />
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Conversations</h2>
            {conversations.length === 0 ? (
              <p className="muted mt-2">No conversations yet. Your first message starts one.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      href={`/mentor?c=${conversation.id}`}
                      className={`block rounded-xl px-2.5 py-2 text-sm transition ${
                        conversation.id === selected?.id
                          ? "bg-brand-50 font-semibold text-brand-700"
                          : "text-ink-700 hover:bg-ink-100"
                      }`}
                    >
                      <span className="line-clamp-1">{conversation.title}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-ink-500">
                        <Badge tone="neutral">{conversation.mode}</Badge>
                        {conversation._count.messages} messages
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="section-title">How it remembers</h2>
            <p className="muted mt-2">
              Each reply is built from your live record: skills and levels, the active roadmap stage,
              pending planner tasks, recent quiz scores and weak topics, and any hackathon you joined.
            </p>
            <p className="muted mt-2">
              Conversations are stored against your account only. Another student cannot open them —
              the id is checked against your session on the server.
            </p>
            {selected ? (
              <p className="mt-3 text-xs text-ink-500">Started {formatDate(selected.createdAt)}</p>
            ) : null}
          </Card>
        </aside>
      </div>
    </div>
  );
}
