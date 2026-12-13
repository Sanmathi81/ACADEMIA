"use client";

import { useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const MODES = [
  { id: "mentor", label: "Mentor", hint: "Plan, debug, decide what to learn next" },
  { id: "hackathon", label: "Hackathon prep", hint: "Scope, timeline, demo plan" },
  { id: "interview", label: "Interview practice", hint: "One question at a time, with feedback" },
  { id: "project", label: "Project guidance", hint: "Architecture and scoping" },
] as const;

const STARTERS: Record<string, string[]> = {
  mentor: [
    "What should I focus on this week?",
    "I have 2 hours today. What is the highest-value thing to do?",
    "Explain my current roadmap stage simply.",
  ],
  hackathon: [
    "Help me scope my hackathon project for a weekend.",
    "What should my 2-minute demo include?",
    "My team has 3 people. How should we split the work?",
  ],
  interview: [
    "Ask me a technical interview question for my target role.",
    "Practise a behavioural question with me.",
    "Review my answer and tell me what was missing.",
  ],
  project: [
    "Help me choose a project that fits my skills.",
    "What data model would this project need?",
    "How do I test this before claiming it works?",
  ],
};

/** Minimal, safe formatting: bold segments, bullets and line breaks. */
function renderContent(content: string) {
  return content.split("\n").map((line, index) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, partIndex) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={partIndex}>{part.slice(2, -2)}</strong>
      ) : (
        <span key={partIndex}>{part}</span>
      ),
    );

    if (line.trim() === "") return <div key={index} className="h-2" />;
    if (line.startsWith("- ")) {
      return (
        <div key={index} className="flex gap-2 pl-1">
          <span className="text-brand-400">•</span>
          <span>{rendered.map((node, i) => (i === 0 ? <span key={i}>{line.slice(2)}</span> : node))}</span>
        </div>
      );
    }
    return <p key={index}>{rendered}</p>;
  });
}

export function MentorChat({
  conversationId,
  initialMessages,
  initialMode,
  initialPrompt,
  aiConfigured,
  studentName,
}: {
  conversationId: string | null;
  initialMessages: Message[];
  initialMode: string;
  initialPrompt?: string;
  aiConfigured: boolean;
  studentName: string;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [mode, setMode] = useState(initialMode);
  const [input, setInput] = useState(initialPrompt ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState(conversationId);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pending]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    setError(null);
    setNotice(null);
    setPending(true);
    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    setInput("");

    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, conversationId: activeConversation, mode }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        conversationId?: string;
        aiAvailable?: boolean;
        reason?: string;
      };

      if (!response.ok || !data.reply) {
        setError(data.error ?? "The mentor could not answer. Try again in a moment.");
        setMessages((current) => current.slice(0, -1));
        return;
      }

      setActiveConversation(data.conversationId ?? activeConversation);
      setMessages((current) => [...current, { role: "assistant", content: data.reply! }]);
      if (!data.aiAvailable) setNotice(data.reason ?? null);
    } catch {
      setError("Network problem — the message was not sent.");
      setMessages((current) => current.slice(0, -1));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-13rem)] min-h-[28rem] flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-ink-200 px-4 py-3">
        {MODES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setMode(entry.id)}
            title={entry.hint}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              mode === entry.id
                ? "bg-brand-600 text-white"
                : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}
          >
            {entry.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setMessages([]);
            setActiveConversation(null);
            setNotice(null);
            setError(null);
          }}
          className="ml-auto text-xs font-semibold text-ink-500 hover:text-ink-900"
        >
          New conversation
        </button>
      </div>

      {!aiConfigured ? (
        <div className="border-b border-warm-400/40 bg-warm-100 px-4 py-2.5 text-xs text-warm-600">
          <strong>AI is not configured on this server.</strong> Replies come from a scripted guide
          built from your saved plan. Add <code>GEMINI_API_KEY</code> to <code>.env</code> to enable
          the live mentor.
        </div>
      ) : null}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-md py-6 text-center">
            <p className="text-sm font-semibold text-ink-900">Hi {studentName.split(" ")[0]} 👋</p>
            <p className="muted mt-1">
              I know your roadmap, skills and weak topics. Ask anything — I give hints before
              answers.
            </p>
            <div className="mt-4 space-y-2">
              {(STARTERS[mode] ?? STARTERS.mentor).map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => send(starter)}
                  className="block w-full rounded-xl border border-ink-200 px-3 py-2 text-left text-sm text-ink-700 hover:border-brand-300 hover:bg-brand-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`mentor-message flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === "user"
                  ? "bg-brand-600 text-white"
                  : "bg-ink-50 text-ink-800 ring-1 ring-ink-100"
              }`}
            >
              <div className="space-y-1">{renderContent(message.content)}</div>
            </div>
          </div>
        ))}

        {pending ? (
          <div className="flex justify-start">
            <div
              className="rounded-2xl bg-ink-50 px-4 py-3 text-sm text-ink-500 ring-1 ring-ink-100"
              role="status"
              aria-label="The mentor is generating a response"
            >
              Thinking about your plan
              <span className="typing-dots ml-1" aria-hidden="true">
                <span>·</span><span>·</span><span>·</span>
              </span>
            </div>
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      {notice ? (
        <div className="border-t border-ink-200 bg-warm-100 px-4 py-2 text-xs text-warm-600">{notice}</div>
      ) : null}
      {error ? (
        <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</div>
      ) : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 border-t border-ink-200 p-3"
      >
        <label htmlFor="mentor-input" className="sr-only">
          Message the mentor
        </label>
        <textarea
          id="mentor-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(input);
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Ask about your plan, a bug, or an interview answer…"
          className="input max-h-32 min-h-[2.75rem] flex-1 resize-none"
        />
        <button type="submit" disabled={pending || input.trim().length === 0} className="btn-primary">
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
