/**
 * 日本時間（JST）の扱い
 *
 * サーバーはUTCで動く。日付や時刻の判断をサーバーのタイムゾーンに任せると、
 * 手元では正しいのに本番でだけ1日ずれる、という不具合になる。
 * ここでJSTとの変換を閉じ込め、他の場所では素のDateを直接組み立てない。
 */

/** JSTはUTC+9で固定（夏時間なし） */
const JST_OFFSET_MINUTES = 9 * 60;

/** "2026-08-20" のような日付文字列 */
export type DateStr = string;

/** JSTの日付・時刻からUTCのDateを作る */
export function jstToUtc(date: DateStr, minutesFromMidnight: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutesFromMidnight - JST_OFFSET_MINUTES));
}

/** UTCのDateをJSTの日付文字列にする */
export function utcToJstDateStr(dt: Date): DateStr {
  const jst = new Date(dt.getTime() + JST_OFFSET_MINUTES * 60_000);
  return jst.toISOString().slice(0, 10);
}

/** UTCのDateをJSTの「時:分」にする */
export function utcToJstTime(dt: Date): string {
  const jst = new Date(dt.getTime() + JST_OFFSET_MINUTES * 60_000);
  return jst.toISOString().slice(11, 16);
}

/** JSTでの曜日（0=日 … 6=土） */
export function jstDayOfWeek(date: DateStr): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** その月の第何週の曜日か（第3月曜の判定に使う） */
export function nthWeekdayOfMonth(date: DateStr): number {
  const day = Number(date.split("-")[2]);
  return Math.floor((day - 1) / 7) + 1;
}

/** 今日（JST）の日付文字列 */
export function todayJst(now: Date = new Date()): DateStr {
  return utcToJstDateStr(now);
}

/** 日付文字列を n 日進める */
export function addDays(date: DateStr, days: number): DateStr {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** 分を "11:30" 形式にする */
export function minutesToLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "11:30" を分にする */
export function labelToMinutes(label: string): number {
  const [h, m] = label.split(":").map(Number);
  return h * 60 + m;
}

/** 表示用（8月20日(水)） */
export function formatJstDate(date: DateStr): string {
  const [, m, d] = date.split("-").map(Number);
  const names = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}月${d}日(${names[jstDayOfWeek(date)]})`;
}
