export type Lang = "zh-HK" | "en-US";

export const LANGS: Lang[] = ["zh-HK", "en-US"];

export interface WorkstationGroup {
  id: string;
  name: string;
  available: number;
}

export interface LibrarySession {
  /** ISO 8601 start, always in Hong Kong time (+08:00) */
  start: string;
  /** ISO 8601 end, always in Hong Kong time (+08:00) */
  end: string;
  groups: WorkstationGroup[];
}

export interface Library {
  code: string;
  name: string;
  /** Localised district label for display */
  district: string;
  /** Canonical Chinese district key, used for filtering across languages */
  districtKey: string;
  address: string;
  phone: string;
  email: string;
  isOpen: boolean;
  /** ISO 8601 timestamp of the upstream reading */
  updatedAt: string;
  sessions: LibrarySession[];
}

export interface LibraryFeed {
  lang: Lang;
  /** Latest upstream reading time across all libraries */
  updatedAt: string | null;
  /** Server time when the feed was assembled, ISO 8601 */
  generatedAt: string;
  libraries: Library[];
  openCount: number;
  districtCount: number;
  /** Sum of every published workstation seat across every session */
  totalAvailable: number;
  source: "live" | "cached";
}

export interface RawWorkstationGroup {
  groupId?: string | number;
  groupName?: string | null;
  availableWktNumber?: number | string | null;
}

export interface RawSession {
  sessionStart?: string | null;
  sessionEnd?: string | null;
  workstationGroup?: RawWorkstationGroup[] | null;
}

export interface RawLibrary {
  libraryCode?: string | null;
  libraryDisplayName?: string | null;
  district?: string | null;
  address?: string | null;
  telephone?: string | null;
  email?: string | null;
  isOpen?: boolean | null;
  lastUpdateDate?: string | null;
  sessionList?: RawSession[] | null;
}
