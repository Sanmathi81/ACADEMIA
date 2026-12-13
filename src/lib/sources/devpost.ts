import "server-only";

import { fetchJson, parseLooseDate, type FetchResult, type NormalizedHackathon } from "@/lib/sources/types";

/**
 * Devpost adapter.
 *
 * Uses Devpost's public hackathon API (the same endpoint devpost.com uses to
 * render its own search page). Every field below is copied from the response —
 * nothing is generated. Fields the source does not publish are left empty and
 * the UI shows "not published by the source" instead of a guess.
 */

type DevpostHackathon = {
  id: number;
  title: string;
  url: string;
  open_state: string;
  displayed_location?: { location?: string };
  organization_name?: string;
  themes?: { name: string }[];
  prize_amount?: string;
  submission_period_dates?: string;
  time_left_to_submission?: string;
  invite_only?: boolean;
  eligibility_requirement_invite_only_description?: string | null;
};

type DevpostResponse = { hackathons?: DevpostHackathon[] };

const ADVANCED_THEME_WORDS = ["research", "phd", "enterprise", "blockchain infrastructure"];

function stripHtml(value: string | undefined): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function modeOf(hackathon: DevpostHackathon): string {
  const location = hackathon.displayed_location?.location ?? "";
  if (/online|virtual/i.test(location)) return "Online";
  if (!location) return "Not published";
  return "In-person";
}

export async function fetchDevpostHackathons(pages = 3): Promise<FetchResult<NormalizedHackathon>> {
  const items: NormalizedHackathon[] = [];
  const errors: string[] = [];

  for (let page = 1; page <= pages; page += 1) {
    try {
      const data = (await fetchJson(
        `https://devpost.com/api/hackathons?status[]=open&order_by=deadline&page=${page}`,
      )) as DevpostResponse;

      const list = data.hackathons ?? [];
      if (list.length === 0) break;

      for (const hackathon of list) {
        if (!hackathon.url || !hackathon.title) continue;

        const themes = (hackathon.themes ?? []).map((theme) => theme.name).filter(Boolean);
        const deadline = parseLooseDate(hackathon.submission_period_dates);
        const location = hackathon.displayed_location?.location ?? "";

        items.push({
          externalId: `devpost:${hackathon.id}`,
          sourceName: "Devpost",
          sourceUrl: hackathon.url,
          title: hackathon.title,
          organization: hackathon.organization_name ?? "",
          mode: modeOf(hackathon),
          themes,
          // Devpost's list API does not publish eligibility; the official page does.
          eligibility: "",
          description: [
            location ? `Location: ${location}.` : "",
            hackathon.submission_period_dates
              ? `Submission period: ${hackathon.submission_period_dates}.`
              : "",
            hackathon.time_left_to_submission ? `${hackathon.time_left_to_submission}.` : "",
          ]
            .filter(Boolean)
            .join(" "),
          prizeInfo: stripHtml(hackathon.prize_amount),
          registrationDeadline: null,
          submissionDeadline: deadline,
          // An estimate, and labelled as one in the UI.
          beginnerFriendly:
            !hackathon.invite_only &&
            /online/i.test(modeOf(hackathon)) &&
            !themes.some((theme) =>
              ADVANCED_THEME_WORDS.some((word) => theme.toLowerCase().includes(word)),
            ),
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
        ? `Devpost could not be reached (${errors[0]}).`
        : "Devpost returned no open hackathons right now.",
    };
  }

  return { ok: true, items };
}

/** Sources that publish hackathons but expose no verified machine-readable feed. */
export const HACKATHON_MANUAL_SOURCES = [
  {
    name: "Smart India Hackathon",
    url: "https://sih.gov.in/",
    note: "Official SIH portal. Problem statements and dates are published here each edition.",
  },
  {
    name: "Unstop",
    url: "https://unstop.com/hackathons",
    note: "Large Indian hackathon listing. Verify eligibility and dates on each event page.",
  },
  {
    name: "Devpost (browse)",
    url: "https://devpost.com/hackathons",
    note: "The same source this app fetches from, if you want to browse manually.",
  },
  {
    name: "AICTE / MoE innovation portals",
    url: "https://www.aicte-india.org/",
    note: "Government programmes and innovation challenges.",
  },
];
