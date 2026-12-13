import "server-only";

import { fetchJson, type FetchResult, type NormalizedInternship } from "@/lib/sources/types";

/**
 * Arbeitnow adapter — a second genuine internship source.
 *
 * Arbeitnow publishes a free, public job-board API with real postings and a
 * link back to the original advertisement. It is used as a fallback because
 * Internshala's public search feed sometimes only returns expired listings.
 *
 * Only postings whose title looks like an internship are kept, and nothing is
 * invented: fields the source does not publish (stipend, duration, deadline)
 * are left empty and the UI says so.
 */

type ArbeitnowJob = {
  slug: string;
  company_name: string;
  title: string;
  description?: string;
  remote?: boolean;
  url: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
};

type ArbeitnowResponse = { data?: ArbeitnowJob[] };

const INTERN_PATTERN = /intern|trainee|working student|graduate programme/i;

function stripHtml(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferSkills(job: ArbeitnowJob): string[] {
  const tags = (job.tags ?? []).filter(Boolean).slice(0, 6);
  const fromTitle = job.title
    .split(/[\s,()/–-]+/)
    .filter((word) => word.length > 2 && /^[A-Z]/.test(word));
  return [...new Set([...tags, ...fromTitle])].slice(0, 6);
}

export async function fetchArbeitnowInternships(): Promise<FetchResult<NormalizedInternship>> {
  try {
    const data = (await fetchJson("https://www.arbeitnow.com/api/job-board-api")) as ArbeitnowResponse;
    const jobs = data.data ?? [];

    const items = jobs
      .filter((job) => job.url && job.title && INTERN_PATTERN.test(job.title))
      .map<NormalizedInternship>((job) => ({
        externalId: `arbeitnow:${job.slug}`,
        sourceName: "Arbeitnow",
        sourceUrl: job.url,
        company: job.company_name,
        role: job.title,
        location: job.location || (job.remote ? "Remote" : "Not specified"),
        workMode: job.remote ? "Remote" : "On-site",
        duration: "",
        stipend: "",
        eligibility: "",
        skills: inferSkills(job),
        domain: (job.tags ?? [])[0] ?? "",
        description: stripHtml(job.description).slice(0, 240),
        applicationDeadline: null,
      }));

    if (items.length === 0) {
      return { ok: false, items: [], reason: "Arbeitnow returned no internship postings right now." };
    }

    return { ok: true, items };
  } catch (error) {
    return { ok: false, items: [], reason: `Arbeitnow could not be reached (${(error as Error).message}).` };
  }
}
