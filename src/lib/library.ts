import type {
  Lang,
  Library,
  LibraryFeed,
  LibrarySession,
  RawLibrary,
  RawSession,
  WorkstationGroup,
} from "./types";

const HK_OFFSET = "+08:00";

/**
 * Plain code-point comparison. Locale-aware collation differs between Node's ICU and the
 * browser, which reorders the server HTML and breaks hydration, so the sort order here
 * must never depend on the runtime locale.
 */
export function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export interface District {
  key: string;
  zh: string;
  en: string;
  aliases?: string[];
}

/** The 18 districts of Hong Kong, in the order the Home Affairs Department lists them. */
export const DISTRICTS: District[] = [
  { key: "中西區", zh: "中西區", en: "Central & Western", aliases: ["Central and West District", "Central and Western"] },
  { key: "灣仔區", zh: "灣仔區", en: "Wan Chai" },
  { key: "東區", zh: "東區", en: "Eastern" },
  { key: "南區", zh: "南區", en: "Southern" },
  { key: "油尖旺區", zh: "油尖旺區", en: "Yau Tsim Mong", aliases: ["Yau Tsim Mong District"] },
  { key: "深水埗區", zh: "深水埗區", en: "Sham Shui Po" },
  { key: "九龍城區", zh: "九龍城區", en: "Kowloon City" },
  { key: "黃大仙區", zh: "黃大仙區", en: "Wong Tai Sin" },
  { key: "觀塘區", zh: "觀塘區", en: "Kwun Tong" },
  { key: "葵青區", zh: "葵青區", en: "Kwai Tsing" },
  { key: "荃灣區", zh: "荃灣區", en: "Tsuen Wan" },
  { key: "屯門區", zh: "屯門區", en: "Tuen Mun" },
  { key: "元朗區", zh: "元朗區", en: "Yuen Long" },
  { key: "北區", zh: "北區", en: "North" },
  { key: "大埔區", zh: "大埔區", en: "Tai Po" },
  { key: "沙田區", zh: "沙田區", en: "Sha Tin" },
  { key: "西貢區", zh: "西貢區", en: "Sai Kung" },
  { key: "離島區", zh: "離島區", en: "Islands", aliases: ["Island District", "Islands District", "Islands"] },
];

const DISTRICT_BY_ZH = new Map(DISTRICTS.map((d) => [d.zh, d]));

function normalizeAlias(value: string): string {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const DISTRICT_BY_ALIAS = (() => {
  const map = new Map<string, District>();
  for (const d of DISTRICTS) {
    for (const alias of [d.zh, d.en, ...(d.aliases ?? [])]) {
      map.set(normalizeAlias(alias), d);
    }
  }
  return map;
})();

/** Resolve an upstream district string (any language, any spacing) to one of the 18 districts. */
export function canonicalDistrict(raw: string | null | undefined): District {
  const cleaned = (raw ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return { key: "其他", zh: "其他", en: "Other" };
  const direct = DISTRICT_BY_ZH.get(cleaned) ?? DISTRICT_BY_ALIAS.get(normalizeAlias(cleaned));
  if (direct) return direct;
  const stripped = cleaned.replace(/\s*district$/i, "");
  const byStrip = DISTRICT_BY_ALIAS.get(normalizeAlias(stripped));
  if (byStrip) return byStrip;
  const startsWith = DISTRICTS.find((d) => cleaned.startsWith(d.zh));
  if (startsWith) return startsWith;
  return { key: cleaned, zh: cleaned, en: cleaned };
}

export function districtLabel(districtKey: string, lang: Lang): string {
  const found = DISTRICT_BY_ZH.get(districtKey) ?? DISTRICT_BY_ALIAS.get(normalizeAlias(districtKey));
  if (!found) return districtKey;
  return lang === "zh-HK" ? found.zh : found.en;
}

/**
 * Upstream sends local Hong Kong wall-clock strings such as `2026-12-12 09:00:00`.
 * Pin them to +08:00 so the browser does not read them as its own timezone.
 */
export function toHongKongIso(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(raw);
  if (match) {
    const [, y, mo, d, h, mi, s] = match;
    return `${y}-${mo}-${d}T${h}:${mi}:${s ?? "00"}${HK_OFFSET}`;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

function cleanText(value: string | null | undefined): string {
  return (value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.max(0, Math.round(parsed));
  }
  return 0;
}

export function normalizeGroups(raw: RawSession["workstationGroup"]): WorkstationGroup[] {
  const groups: WorkstationGroup[] = [];
  const seen = new Set<string>();
  for (const group of raw ?? []) {
    if (!group) continue;
    const name = cleanText(group.groupName);
    if (!name) continue;
    const id = cleanText(String(group.groupId ?? name)) || name;
    if (seen.has(id)) continue;
    seen.add(id);
    groups.push({ id, name, available: toNumber(group.availableWktNumber) });
  }
  return groups;
}

export function normalizeSessions(raw: RawSession[] | null | undefined): LibrarySession[] {
  const sessions: LibrarySession[] = [];
  const seen = new Set<string>();
  for (const session of raw ?? []) {
    if (!session) continue;
    const start = toHongKongIso(session.sessionStart);
    if (!start) continue;
    if (seen.has(start)) continue;
    seen.add(start);
    sessions.push({
      start,
      end: toHongKongIso(session.sessionEnd),
      groups: normalizeGroups(session.workstationGroup),
    });
  }
  return sessions.sort((a, b) => compareStrings(a.start, b.start));
}

export function normalizeLibrary(raw: RawLibrary, lang: Lang, districtKeyOverride?: string): Library | null {
  const code = cleanText(raw.libraryCode);
  const name = cleanText(raw.libraryDisplayName);
  if (!code || !name) return null;
  const districtKey = districtKeyOverride ?? canonicalDistrict(raw.district).key;
  return {
    code,
    name,
    district: districtLabel(districtKey, lang),
    districtKey,
    address: cleanText(raw.address),
    phone: cleanText(raw.telephone),
    email: cleanText(raw.email),
    isOpen: raw.isOpen === true,
    updatedAt: toHongKongIso(raw.lastUpdateDate),
    sessions: normalizeSessions(raw.sessionList),
  };
}

export function sessionTotal(session: LibrarySession | undefined): number {
  if (!session) return 0;
  return session.groups.reduce((sum, group) => sum + group.available, 0);
}

export function normalizeFeed(
  raw: unknown,
  lang: Lang,
  districtKeyByCode?: Map<string, string>,
  now: Date = new Date(),
): LibraryFeed {
  const rows = Array.isArray(raw) ? (raw as RawLibrary[]) : [];
  const libraries: Library[] = [];
  for (const row of rows) {
    if (!row) continue;
    const code = cleanText(row.libraryCode);
    const library = normalizeLibrary(row, lang, code ? districtKeyByCode?.get(code) : undefined);
    if (library) libraries.push(library);
  }
  libraries.sort((a, b) => compareStrings(a.name, b.name));

  const updatedAt = libraries.reduce<string | null>((latest, library) => {
    if (!library.updatedAt) return latest;
    if (!latest) return library.updatedAt;
    return library.updatedAt > latest ? library.updatedAt : latest;
  }, null);

  const districts = new Set(libraries.map((library) => library.districtKey));
  const totalAvailable = libraries.reduce(
    (sum, library) => sum + library.sessions.reduce((inner, session) => inner + sessionTotal(session), 0),
    0,
  );

  return {
    lang,
    updatedAt,
    generatedAt: now.toISOString(),
    libraries,
    openCount: libraries.filter((library) => library.isOpen).length,
    districtCount: districts.size,
    totalAvailable,
    source: "live",
  };
}

export interface SessionSlot {
  key: string;
  start: string;
  end: string;
}

/** Every distinct session start published across the feed, earliest first. */
export function sessionSlots(libraries: Library[]): SessionSlot[] {
  const slots = new Map<string, SessionSlot>();
  for (const library of libraries) {
    for (const session of library.sessions) {
      if (slots.has(session.start)) {
        const existing = slots.get(session.start)!;
        if (session.end > existing.end) existing.end = session.end;
        continue;
      }
      slots.set(session.start, { key: session.start, start: session.start, end: session.end });
    }
  }
  return [...slots.values()].sort((a, b) => compareStrings(a.key, b.key)).slice(0, 4);
}

export function pickSession(library: Library, slotKey: string | null): LibrarySession | undefined {
  if (!slotKey) return undefined;
  return library.sessions.find((session) => session.start === slotKey);
}

export function availableAt(library: Library, slotKey: string | null): number {
  return sessionTotal(pickSession(library, slotKey));
}

export function isSlotLive(slot: SessionSlot, now: Date): boolean {
  const start = new Date(slot.start).getTime();
  const end = new Date(slot.end).getTime();
  const t = now.getTime();
  return t >= start && t < end;
}

export type Filter = {
  district: string | null;
  query: string;
  openOnly: boolean;
  seatsOnly: boolean;
  favouritesOnly: boolean;
  favourites: string[];
  slotKey: string | null;
};

export function matchesQuery(library: Library, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [library.name, library.district, library.districtKey, library.code, library.address]
    .join(" ")
    .toLowerCase();
  return needle
    .split(/\s+/)
    .filter(Boolean)
    .every((part) => haystack.includes(part));
}

export function filterLibraries(libraries: Library[], filter: Filter): Library[] {
  const favouriteSet = new Set(filter.favourites);
  return libraries.filter((library) => {
    if (filter.district && library.districtKey !== filter.district) return false;
    if (!matchesQuery(library, filter.query)) return false;
    if (filter.openOnly && !library.isOpen) return false;
    if (filter.favouritesOnly && !favouriteSet.has(library.code)) return false;
    if (filter.seatsOnly && availableAt(library, filter.slotKey) <= 0) return false;
    return true;
  });
}

/** Busiest first: the library with the most free seats in the chosen session leads. */
export function sortByAvailability(libraries: Library[], slotKey: string | null): Library[] {
  return [...libraries].sort((a, b) => {
    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
    const diff = availableAt(b, slotKey) - availableAt(a, slotKey);
    if (diff !== 0) return diff;
    return compareStrings(a.code, b.code);
  });
}

export function districtCounts(libraries: Library[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const library of libraries) {
    counts.set(library.districtKey, (counts.get(library.districtKey) ?? 0) + 1);
  }
  return counts;
}

/** Largest single group figure in the feed, used to scale the brick meters honestly. */
export function peakGroupAvailability(libraries: Library[]): number {
  let peak = 0;
  for (const library of libraries) {
    for (const session of library.sessions) {
      for (const group of session.groups) {
        if (group.available > peak) peak = group.available;
      }
    }
  }
  return Math.max(peak, 1);
}

export function availabilityLevel(available: number): "full" | "low" | "steady" | "plenty" {
  if (available <= 0) return "full";
  if (available <= 2) return "low";
  if (available <= 5) return "steady";
  return "plenty";
}

export function mapsUrl(library: Library): string {
  const query = [library.name, library.address].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
