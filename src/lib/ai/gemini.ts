import "server-only";

/**
 * Google Gemini integration.
 *
 * The API key is read from the server environment only. Nothing in this file
 * is importable from a client component (`server-only` guards it), so the key
 * can never leak into the browser bundle.
 */

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type AiResult =
  | { ok: true; text: string; model: string }
  | { ok: false; reason: "not_configured" | "upstream_error"; detail: string };

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** Models tried in order; the first that answers wins. */
function candidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const defaults = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];
  return configured ? [configured, ...defaults.filter((m) => m !== configured)] : defaults;
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

type GenerateOptions = {
  system: string;
  messages: ChatTurn[];
  temperature?: number;
  maxOutputTokens?: number;
};

/**
 * Calls Gemini's generateContent endpoint. Returns a typed failure instead of
 * throwing so callers can render an honest "AI unavailable" state.
 */
export async function generateText(options: GenerateOptions): Promise<AiResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      reason: "not_configured",
      detail: "GEMINI_API_KEY is not set on the server.",
    };
  }

  const body = {
    systemInstruction: { parts: [{ text: options.system }] },
    contents: options.messages.map((turn) => ({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.content }],
    })),
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxOutputTokens ?? 1200,
    },
  };

  let lastError = "No model responded.";

  for (const model of candidateModels()) {
    try {
      const response = await fetch(`${ENDPOINT}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        const text = await response.text();
        lastError = `${model}: HTTP ${response.status} ${text.slice(0, 300)}`;
        continue;
      }

      const data = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();

      if (text) return { ok: true, text, model };

      lastError = `${model}: empty response`;
    } catch (error) {
      lastError = `${model}: ${(error as Error).message}`;
    }
  }

  return { ok: false, reason: "upstream_error", detail: lastError };
}
