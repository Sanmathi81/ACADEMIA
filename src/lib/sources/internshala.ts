import "server-only";

import {
  fetchJson,
  parseLooseDate,
  type FetchResult,
  type NormalizedInternship,
} from "@/lib/sources/types";

/**
 * Internshala adapter.
 *
 * Uses the public JSON endpoint that powers internshala.com's own internship
 * search page. Fields are copied verbatim; Internshala does not publish a
 * skills list on the listing, so the skills shown are labelled in the UI as
 * inferred from the role category, never presented as source data.
 */

type InternshalaRecord = {
  id: number;
  title: string;
  company_name: string;
  url: string;
  work_from_home?: boolean;
  location_names?: string[];
  duration?: string;
  stipend?: { salary?: string } | null;
  application_deadline?: string;
  profile_name?: string;
  is_active?: boolean;
  is_international_job?: boolean;
  start_date?: string;
};

type InternshalaResponse = { internships_meta?: Record<string, InternshalaRecord> };

const SKILLS_BY_PROFILE: { match: RegExp; skills: string[] }[] = [
  { match: /data science|data science\/machine/i, skills: ["Python", "Pandas", "SQL", "Machine Learning", "Statistics"] },
  { match: /machine learning|artificial intelligence|\bai\b/i, skills: ["Python", "scikit-learn", "Pandas", "Mathematics"] },
  { match: /web development|full stack/i, skills: ["HTML", "CSS", "JavaScript", "React", "Node.js"] },
  { match: /frontend|react/i, skills: ["HTML", "CSS", "JavaScript", "React"] },
  { match: /backend|node/i, skills: ["Node.js", "Databases", "REST APIs"] },
  { match: /python|django|flask/i, skills: ["Python", "SQL", "Web Frameworks"] },
  { match: /android|ios|mobile/i, skills: ["Kotlin or Dart", "Mobile UI", "APIs"] },
  { match: /digital marketing|social media/i, skills: ["SEO", "Content Writing", "Analytics", "Social Media"] },
  { match: /graphic design|design/i, skills: ["Figma", "Typography", "Layout"] },
  { match: /content writing|content/i, skills: ["Writing", "Research", "Editing"] },
  { match: /business development|sales/i, skills: ["Communication", "Market Research", "Negotiation"] },
  { match: /cyber|security/i, skills: ["Networking", "Linux", "Web Security"] },
  { match: /human resources|hr/i, skills: ["Communication", "Screening", "Spreadsheets"] },
  { match: /finance|account/i, skills: ["Excel", "Accounting Basics", "Analysis"] },
];

function inferSkills(profileName: string): string[] {
  for (const entry of SKILLS_BY_PROFILE) {
    if (entry.match.test(profileName)) return entry.skills;
  }
  return [];
}

export async function fetchInternshalaInternships(
  pages = 3,
): Promise<FetchResult<NormalizedInternship>> {
  const items: NormalizedInternship[] = [];
  const errors: string[] = [];

  for (let page = 1; page <= pages; page += 1) {
    try {
      const data = (await fetchJson(
        `https://internshala.com/hiring/search?page=${page}`,
      )) as InternshalaResponse;

      const records = Object.values(data.internships_meta ?? {});
      if (records.length === 0) break;

      for (const record of records) {
        if (!record.url || !record.title || !record.company_name) continue;
        if (record.is_active === false) continue;

        const deadline = parseLooseDate(record.application_deadline);
        // Skip anything already closed — the listing page still returns them.
        if (deadline && deadline.getTime() < Date.now()) continue;

        const profileName = record.profile_name ?? "";
        const location = record.work_from_home
          ? "Work from home"
          : (record.location_names ?? []).join(", ");

        items.push({
          externalId: `internshala:${record.id}`,
          sourceName: "Internshala",
          sourceUrl: `https://internshala.com/internship/detail/${record.url}`,
          company: record.company_name,
          role: record.title,
          location: location || "Not specified",
          workMode: record.work_from_home ? "Remote" : location ? "On-site" : "Not specified",
          duration: record.duration ?? "",
          stipend: record.stipend?.salary ?? "",
          eligibility: "",
          skills: inferSkills(`${profileName} ${record.title}`),
          domain: profileName,
          description: [
            record.start_date ? `Start: ${record.start_date}.` : "",
            record.duration ? `Duration: ${record.duration}.` : "",
            record.application_deadline ? `Apply by ${record.application_deadline}.` : "",
          ]
            .filter(Boolean)
            .join(" "),
          applicationDeadline: deadline,
        });
      }
    } catch (error) {
      errors.push(`page ${page}: ${(error as Error).message}`);
    }
  }

  if (items.length === 0) {
    return {
      ok: false,
      items: [],
      reason: errors.length
        ? `Internshala could not be reached (${errors[0]}).`
        : "Internshala returned no internships with an open deadline right now.",
    };
  }

  return { ok: true, items };
}

/** Internship portals without a verified machine-readable feed. */
export const INTERNSHIP_MANUAL_SOURCES = [
  {
    name: "Internshala (browse)",
    url: "https://internshala.com/internships",
    note: "The same source this app fetches from, if you want to search manually.",
  },
  {
    name: "National Internship Portal (AICTE)",
    url: "https://nats.education.gov.in/",
    note: "Government internship portal. Registration and listings live on the portal itself.",
  },
  {
    name: "Ministry of Corporate Affairs internships",
    url: "https://www.mca.gov.in/",
    note: "Government internship schemes are announced here.",
  },
  {
    name: "LinkedIn internship search",
    url: "https://www.linkedin.com/jobs/search/?keywords=internship",
    note: "Company career pages are the original source — always apply there when possible.",
  },
];
