import "server-only";

/**
 * Normalised shapes shared by every opportunity source adapter.
 *
 * An adapter must only ever return data it actually received from the source.
 * If a fetch fails, it returns `ok: false` with a reason — it must never invent
 * listings, deadlines or links.
 */

export type SourceStatus = {
  source: string;
  label: string;
  ok: boolean;
  count: number;
  reason?: string;
};

export type NormalizedHackathon = {
  externalId: string;
  sourceName: string;
  sourceUrl: string;
  title: string;
  organization: string;
  mode: string;
  themes: string[];
  eligibility: string;
  description: string;
  prizeInfo: string;
  registrationDeadline: Date | null;
  submissionDeadline: Date | null;
  beginnerFriendly: boolean;
};

export type NormalizedInternship = {
  externalId: string;
  sourceName: string;
  sourceUrl: string;
  company: string;
  role: string;
  location: string;
  workMode: string;
  duration: string;
  stipend: string;
  eligibility: string;
  skills: string[];
  domain: string;
  description: string;
  applicationDeadline: Date | null;
};

export type FetchResult<T> = {
  ok: boolean;
  items: T[];
  reason?: string;
};

const USER_AGENT =
  "ACADEMIA/1.0 (student opportunity discovery; contact: academia-app)";

export async function fetchJson(url: string, timeoutMs = 15_000): Promise<unknown> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * Parses the date formats published by opportunity sources.
 * Returns null rather than guessing when the format is not understood.
 */
export function parseLooseDate(input: string | null | undefined): Date | null {
  if (!input) return null;
  const text = input.trim();
  if (!text) return null;

  // "22 Jan' 24", "22 Jan '24"
  const short = text.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s*'?\s*(\d{2,4})$/);
  if (short) {
    const [, day, month, yearRaw] = short;
    const year = yearRaw.length === 2 ? 2000 + Number(yearRaw) : Number(yearRaw);
    const parsed = new Date(`${month} ${day}, ${year}`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  // "Oct 27 - Dec 22, 2026" -> use the closing date
  if (text.includes(" - ")) {
    const tail = text.split(" - ").pop()!.trim();
    const withYear = /\d{4}/.test(tail) ? tail : `${tail}, ${new Date().getFullYear()}`;
    const parsed = new Date(withYear);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const direct = new Date(text);
  return Number.isNaN(direct.getTime()) ? null : direct;
}
