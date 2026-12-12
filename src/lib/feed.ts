import { normalizeFeed } from "./library";
import type { Lang, LibraryFeed } from "./types";

export const UPSTREAM_ENDPOINT =
  "https://sls.hkpl.gov.hk/api/cfm-admin-service/open-api/library/selectLibraryPageInfoForPSI";

/** Upstream figures refresh roughly every minute; 180s keeps us responsive without hammering LCSD. */
export const FEED_REVALIDATE_SECONDS = 180;

type CacheEntry = { feed: LibraryFeed; stamp: number };

const lastGood = new Map<Lang, CacheEntry>();

const REQUEST_TIMEOUT_MS = 9_000;

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "LibraryPulseHK/1.0 (+https://librarypulse-hk.vercel.app)" },
    next: { revalidate: FEED_REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HKPL upstream responded ${response.status}`);
  }
  return response.json();
}

/**
 * Hong Kong district keys always come from the Chinese feed (stable, canonical);
 * the English feed supplies translated names and addresses.
 */
async function districtKeyByCode(): Promise<Map<string, string>> {
  const raw = await getJson(`${UPSTREAM_ENDPOINT}?language=zh-HK`);
  const feed = normalizeFeed(raw, "zh-HK");
  return new Map(feed.libraries.map((library) => [library.code, library.districtKey]));
}

export async function fetchFeed(lang: Lang): Promise<LibraryFeed> {
  const [raw, keys] = await Promise.all([
    getJson(`${UPSTREAM_ENDPOINT}?language=${lang}`),
    lang === "en-US" ? districtKeyByCode().catch(() => undefined) : Promise.resolve(undefined),
  ]);
  const feed = normalizeFeed(raw, lang, keys);
  if (feed.libraries.length === 0) {
    throw new Error("HKPL upstream returned no libraries");
  }
  lastGood.set(lang, { feed, stamp: Date.now() });
  return feed;
}

export function lastGoodFeed(lang: Lang): LibraryFeed | null {
  return lastGood.get(lang)?.feed ?? null;
}
