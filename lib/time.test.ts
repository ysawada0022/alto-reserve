import { describe, expect, it } from "vitest";
import {
  addDays,
  jstDayOfWeek,
  jstToUtc,
  utcToJstDateStr,
  utcToJstTime,
} from "./time";

/**
 * 時刻の変換は、手元（JST）では正しく本番（UTC）でだけ壊れることがある。
 * 日付が変わる境界を明示的に確かめる。
 */

describe("JST と UTC の変換", () => {
  it("JSTの11:00はUTCの02:00", () => {
    const utc = jstToUtc("2026-08-20", 11 * 60);
    expect(utc.toISOString()).toBe("2026-08-20T02:00:00.000Z");
  });

  it("JSTの午前0時は前日のUTC15:00", () => {
    const utc = jstToUtc("2026-08-20", 0);
    expect(utc.toISOString()).toBe("2026-08-19T15:00:00.000Z");
  });

  it("往復しても同じ日付になる", () => {
    // UTCでは前日になる時刻でも、JSTの日付は変わらない
    const utc = jstToUtc("2026-08-20", 9 * 60);
    expect(utcToJstDateStr(utc)).toBe("2026-08-20");
    expect(utcToJstTime(utc)).toBe("09:00");
  });

  it("UTCで日付が変わる深夜も正しく戻る", () => {
    const utc = jstToUtc("2026-08-20", 8 * 60 + 30);
    expect(utc.toISOString()).toBe("2026-08-19T23:30:00.000Z");
    expect(utcToJstDateStr(utc)).toBe("2026-08-20");
  });
});

describe("曜日", () => {
  it("2026-08-18 は火曜", () => {
    expect(jstDayOfWeek("2026-08-18")).toBe(2);
  });

  it("2026-08-23 は日曜", () => {
    expect(jstDayOfWeek("2026-08-23")).toBe(0);
  });
});

describe("日付の加算", () => {
  it("月をまたぐ", () => {
    expect(addDays("2026-08-31", 1)).toBe("2026-09-01");
  });

  it("年をまたぐ", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("うるう年の2月末", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});
