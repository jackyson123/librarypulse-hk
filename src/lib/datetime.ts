/**
 * All timestamps in this app are Hong Kong wall-clock values. Hong Kong has no daylight
 * saving, so shifting the epoch by +08:00 and reading the UTC parts gives a formatting
 * result that is identical in Node (server render) and the browser — no ICU locale
 * differences, no hydration mismatch.
 */
const HK_OFFSET_MS = 8 * 60 * 60 * 1000;

const WEEKDAY_ZH = ["日", "一", "二", "三", "四", "五", "六"];
const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function hkParts(iso: string): Date | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() + HK_OFFSET_MS);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function hkTime(iso: string | null | undefined, lang: "zh-HK" | "en-US"): string {
  if (!iso) return lang === "zh-HK" ? "未有資料" : "n/a";
  const date = hkParts(iso);
  if (!date) return "—";
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function hkDateTime(iso: string | null | undefined, lang: "zh-HK" | "en-US"): string {
  if (!iso) return lang === "zh-HK" ? "未有資料" : "n/a";
  const date = hkParts(iso);
  if (!date) return "—";
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  const day = date.getUTCDate();
  const month = date.getUTCMonth();
  return lang === "zh-HK" ? `${month + 1}月${day}日 ${time}` : `${day} ${MONTH_EN[month]} ${time}`;
}

export function hkDayLabel(iso: string | null | undefined, lang: "zh-HK" | "en-US"): string {
  if (!iso) return "";
  const date = hkParts(iso);
  if (!date) return "";
  const day = date.getUTCDate();
  const month = date.getUTCMonth();
  const weekday = date.getUTCDay();
  return lang === "zh-HK"
    ? `${month + 1}月${day}日 週${WEEKDAY_ZH[weekday]}`
    : `${WEEKDAY_EN[weekday]} ${day} ${MONTH_EN[month]}`;
}

export function rangeLabel(start: string, end: string, lang: "zh-HK" | "en-US"): string {
  return `${hkTime(start, lang)}–${hkTime(end, lang)}`;
}

export function clockParts(totalSeconds: number): { minutes: string; seconds: string } {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return { minutes: String(minutes).padStart(2, "0"), seconds: String(seconds).padStart(2, "0") };
}
