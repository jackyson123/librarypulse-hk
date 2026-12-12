import { describe, expect, it } from "vitest";
import {
  availabilityLevel,
  availableAt,
  canonicalDistrict,
  districtLabel,
  filterLibraries,
  isSlotLive,
  mapsUrl,
  normalizeFeed,
  normalizeGroups,
  normalizeSessions,
  peakGroupAvailability,
  pickSession,
  sessionSlots,
  sessionTotal,
  sortByAvailability,
  toHongKongIso,
  type Filter,
} from "../src/lib/library";
import type { RawLibrary } from "../src/lib/types";

const RAW: RawLibrary[] = [
  {
    libraryCode: "ABEPL",
    libraryDisplayName: "香港仔公共圖書館",
    district: "南區",
    address: "香港仔市政大廈三樓",
    telephone: "2921 1056",
    email: "apl@lcsd.gov.hk",
    isOpen: true,
    lastUpdateDate: "2026-12-12 09:30:52",
    sessionList: [
      {
        sessionStart: "2026-12-12 09:00:00",
        sessionEnd: "2026-12-12 10:00:00",
        workstationGroup: [
          { groupId: "150", groupName: "兒童圖書館", availableWktNumber: 4 },
          { groupId: "151", groupName: "電腦資訊中心 ", availableWktNumber: 6 },
        ],
      },
      {
        sessionStart: "2026-12-12 10:00:00",
        sessionEnd: "2026-12-12 11:00:00",
        workstationGroup: [{ groupId: "151", groupName: "電腦資訊中心", availableWktNumber: 0 }],
      },
    ],
  },
  {
    libraryCode: "ALCPL",
    libraryDisplayName: "鴨脷洲公共圖書館",
    district: "南區\r\n",
    address: "鴨脷洲市政大廈5樓",
    telephone: "2921 1007",
    email: "alcpl@lcsd.gov.hk",
    isOpen: false,
    lastUpdateDate: "2026-12-12 09:30:52",
    sessionList: [
      {
        sessionStart: "2026-12-12 10:00:00",
        sessionEnd: "2026-12-12 11:00:00",
        workstationGroup: [
          { groupId: "154", groupName: "成人圖書館", availableWktNumber: 3 },
          { groupId: "155", groupName: "兒童圖書館", availableWktNumber: 1 },
        ],
      },
      {
        sessionStart: "2026-12-12 11:00:00",
        sessionEnd: "2026-12-12 12:00:00",
        workstationGroup: [{ groupId: "154", groupName: "成人圖書館", availableWktNumber: 3 }],
      },
    ],
  },
  {
    libraryCode: "SKPL",
    libraryDisplayName: "沙田公共圖書館",
    district: "沙田區",
    address: "沙田源禾路一號",
    telephone: "2694 3788",
    email: null,
    isOpen: true,
    lastUpdateDate: "2026-12-12 09:31:40",
    sessionList: [
      {
        sessionStart: "2026-12-12 09:00:00",
        sessionEnd: "2026-12-12 10:00:00",
        workstationGroup: [{ groupId: "160", groupName: "成人圖書館", availableWktNumber: 0 }],
      },
    ],
  },
];

const baseFilter: Filter = {
  district: null,
  query: "",
  openOnly: false,
  seatsOnly: false,
  favouritesOnly: false,
  favourites: [],
  slotKey: "2026-12-12T09:00:00+08:00",
};

describe("toHongKongIso", () => {
  it("pins upstream wall-clock strings to +08:00", () => {
    expect(toHongKongIso("2026-12-12 09:00:00")).toBe("2026-12-12T09:00:00+08:00");
    expect(toHongKongIso("2026-12-12 09:00")).toBe("2026-12-12T09:00:00+08:00");
  });

  it("returns an empty string for unparseable input", () => {
    expect(toHongKongIso("")).toBe("");
    expect(toHongKongIso(null)).toBe("");
    expect(toHongKongIso("not a date")).toBe("");
  });
});

describe("canonicalDistrict", () => {
  it("matches the Chinese label with stray whitespace", () => {
    expect(canonicalDistrict("南區\r\n").key).toBe("南區");
    expect(canonicalDistrict(" 沙田區 ").key).toBe("沙田區");
  });

  it("matches the English label and its LCSD aliases", () => {
    expect(canonicalDistrict("Yau Tsim Mong District").key).toBe("油尖旺區");
    expect(canonicalDistrict("Island District").key).toBe("離島區");
    expect(canonicalDistrict("Central and West District").key).toBe("中西區");
  });

  it("renders the label in the active language", () => {
    expect(districtLabel("離島區", "en-US")).toBe("Islands");
    expect(districtLabel("離島區", "zh-HK")).toBe("離島區");
  });
});

describe("normalizeGroups / normalizeSessions", () => {
  it("trims group names and drops unnamed or duplicate groups", () => {
    const groups = normalizeGroups([
      { groupId: "1", groupName: " 電腦資訊中心 ", availableWktNumber: 4 },
      { groupId: "1", groupName: "電腦資訊中心", availableWktNumber: 9 },
      { groupId: "2", groupName: "   ", availableWktNumber: 3 },
      { groupId: "3", groupName: "兒童圖書館", availableWktNumber: null },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toEqual({ id: "1", name: "電腦資訊中心", available: 4 });
    expect(groups[1].available).toBe(0);
  });

  it("sorts sessions by start and keeps only the first of duplicates", () => {
    const sessions = normalizeSessions([
      { sessionStart: "2026-12-12 10:00:00", sessionEnd: "2026-12-12 11:00:00" },
      { sessionStart: "2026-12-12 09:00:00", sessionEnd: "2026-12-12 10:00:00" },
      { sessionStart: "2026-12-12 10:00:00", sessionEnd: "2026-12-12 11:00:00" },
      { sessionStart: null, sessionEnd: null },
    ]);
    expect(sessions.map((session) => session.start)).toEqual([
      "2026-12-12T09:00:00+08:00",
      "2026-12-12T10:00:00+08:00",
    ]);
  });
});

describe("normalizeFeed", () => {
  const feed = normalizeFeed(RAW, "zh-HK", undefined, new Date("2026-12-12T01:35:00Z"));

  it("keeps every library and reports the latest reading", () => {
    expect(feed.libraries).toHaveLength(3);
    expect(feed.updatedAt).toBe("2026-12-12T09:31:40+08:00");
    expect(feed.openCount).toBe(2);
    expect(feed.districtCount).toBe(2);
    expect(feed.source).toBe("live");
  });

  it("sums every published seat once per session", () => {
    const abep = feed.libraries.find((library) => library.code === "ABEPL")!;
    expect(sessionTotal(abep.sessions[0])).toBe(10);
    expect(sessionTotal(abep.sessions[1])).toBe(0);
    expect(feed.totalAvailable).toBe(10 + 0 + 4 + 3 + 0);
  });

  it("tolerates an empty or malformed body", () => {
    expect(normalizeFeed(null, "zh-HK").libraries).toHaveLength(0);
    expect(normalizeFeed({}, "zh-HK").libraries).toHaveLength(0);
  });

  it("localises names through the English feed", () => {
    const english = normalizeFeed(
      [{ ...RAW[0], libraryDisplayName: "Aberdeen Public Library", district: "Southern District" }],
      "en-US",
      new Map([["ABEPL", "南區"]]),
    );
    expect(english.libraries[0].district).toBe("Southern");
    expect(english.libraries[0].districtKey).toBe("南區");
  });
});

describe("session helpers", () => {
  const feed = normalizeFeed(RAW, "zh-HK");
  const slots = sessionSlots(feed.libraries);

  it("lists each distinct session start once, earliest first", () => {
    expect(slots.map((slot) => slot.start)).toEqual([
      "2026-12-12T09:00:00+08:00",
      "2026-12-12T10:00:00+08:00",
      "2026-12-12T11:00:00+08:00",
    ]);
  });

  it("reports zero availability for a session a library does not publish", () => {
    const skpl = feed.libraries.find((library) => library.code === "SKPL")!;
    expect(pickSession(skpl, "2026-12-12T10:00:00+08:00")).toBeUndefined();
    expect(availableAt(skpl, "2026-12-12T10:00:00+08:00")).toBe(0);
    expect(availableAt(skpl, "2026-12-12T09:00:00+08:00")).toBe(0);
  });

  it("detects whether a slot is running now", () => {
    const slot = slots[0];
    expect(isSlotLive(slot, new Date("2026-12-12T09:30:00+08:00"))).toBe(true);
    expect(isSlotLive(slot, new Date("2026-12-12T08:59:00+08:00"))).toBe(false);
    expect(isSlotLive(slot, new Date("2026-12-12T10:00:00+08:00"))).toBe(false);
  });
});

describe("filterLibraries", () => {
  const feed = normalizeFeed(RAW, "zh-HK");

  it("filters by district", () => {
    const result = filterLibraries(feed.libraries, { ...baseFilter, district: "南區" });
    expect(result.map((library) => library.code).sort()).toEqual(["ABEPL", "ALCPL"]);
  });

  it("matches name, address and district in a search query", () => {
    expect(filterLibraries(feed.libraries, { ...baseFilter, query: "沙田" })).toHaveLength(1);
    expect(filterLibraries(feed.libraries, { ...baseFilter, query: "源禾路" })).toHaveLength(1);
    expect(filterLibraries(feed.libraries, { ...baseFilter, query: "圖書館" })).toHaveLength(3);
    expect(filterLibraries(feed.libraries, { ...baseFilter, query: "skpl" })).toHaveLength(1);
    expect(filterLibraries(feed.libraries, { ...baseFilter, query: "旺角" })).toHaveLength(0);
  });

  it("only shows open libraries when asked", () => {
    const result = filterLibraries(feed.libraries, { ...baseFilter, openOnly: true });
    expect(result.every((library) => library.isOpen)).toBe(true);
    expect(result).toHaveLength(2);
  });

  it("only shows libraries with a free seat in the chosen session", () => {
    const result = filterLibraries(feed.libraries, { ...baseFilter, seatsOnly: true });
    expect(result.map((library) => library.code)).toEqual(["ABEPL"]);
  });

  it("only shows favourites when asked", () => {
    const result = filterLibraries(feed.libraries, { ...baseFilter, favouritesOnly: true, favourites: ["SKPL"] });
    expect(result.map((library) => library.code)).toEqual(["SKPL"]);
  });
});

describe("sortByAvailability", () => {
  it("puts open libraries first, then the busiest session", () => {
    const feed = normalizeFeed(RAW, "zh-HK");
    const ordered = sortByAvailability(feed.libraries, "2026-12-12T09:00:00+08:00");
    expect(ordered.map((library) => library.code)).toEqual(["ABEPL", "SKPL", "ALCPL"]);
  });
});

describe("meter helpers", () => {
  it("classifies availability bands", () => {
    expect(availabilityLevel(0)).toBe("full");
    expect(availabilityLevel(2)).toBe("low");
    expect(availabilityLevel(5)).toBe("steady");
    expect(availabilityLevel(6)).toBe("plenty");
  });

  it("finds the largest single group figure for scale", () => {
    const feed = normalizeFeed(RAW, "zh-HK");
    expect(peakGroupAvailability(feed.libraries)).toBe(6);
    expect(peakGroupAvailability([])).toBe(1);
  });
});

describe("mapsUrl", () => {
  it("encodes the library name and address", () => {
    const feed = normalizeFeed(RAW, "zh-HK");
    const aberdeen = feed.libraries.find((library) => library.code === "ABEPL")!;
    const url = mapsUrl(aberdeen);
    expect(url).toContain("https://www.google.com/maps/search/?api=1&query=");
    expect(url).toContain(encodeURIComponent("香港仔公共圖書館"));
  });
});
