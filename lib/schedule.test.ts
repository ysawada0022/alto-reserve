import { describe, expect, it } from "vitest";
import {
  candidateStartTimes,
  isClosedDay,
  occupiedSlots,
  openHoursOf,
} from "./schedule";
import { labelToMinutes, minutesToLabel, nthWeekdayOfMonth } from "./time";

/**
 * 営業時間まわりは「境界」を間違えやすい。
 * 最終受付ちょうど、閉店ちょうど、定休日の前後を明示的に確かめる。
 */

describe("定休日", () => {
  it("火曜は休み", () => {
    // 2026-08-18 は火曜
    expect(isClosedDay("2026-08-18")).toBe(true);
  });

  it("第3月曜は休み", () => {
    // 2026-08-17 は第3月曜（17日 → 3週目）
    expect(nthWeekdayOfMonth("2026-08-17")).toBe(3);
    expect(isClosedDay("2026-08-17")).toBe(true);
  });

  it("第1・第2月曜は営業する", () => {
    expect(isClosedDay("2026-08-03")).toBe(false);
    expect(isClosedDay("2026-08-10")).toBe(false);
  });

  it("定休日は営業時間が取れない", () => {
    expect(openHoursOf("2026-08-18")).toBeNull();
  });
});

describe("営業時間", () => {
  it("平日は11:00開店・最終受付19:30", () => {
    const h = openHoursOf("2026-08-19")!; // 水曜
    expect(minutesToLabel(h.open)).toBe("11:00");
    expect(minutesToLabel(h.close)).toBe("21:00");
    expect(minutesToLabel(h.lastOrder)).toBe("19:30");
  });

  it("土日は10:00開店", () => {
    const sat = openHoursOf("2026-08-22")!;
    const sun = openHoursOf("2026-08-23")!;
    expect(minutesToLabel(sat.open)).toBe("10:00");
    expect(minutesToLabel(sun.open)).toBe("10:00");
  });
});

describe("選べる開始時刻", () => {
  it("定休日は空になる", () => {
    expect(candidateStartTimes("2026-08-18", 60)).toEqual([]);
  });

  it("最初は開店時刻", () => {
    const times = candidateStartTimes("2026-08-19", 60);
    expect(minutesToLabel(times[0])).toBe("11:00");
  });

  it("閉店までに終わらない時刻は出さない", () => {
    // 平日の閉店は21:00。150分の施術は18:30開始が最後になる
    const times = candidateStartTimes("2026-08-19", 150);
    const last = times[times.length - 1];
    expect(minutesToLabel(last)).toBe("18:30");
    expect(last + 150).toBe(labelToMinutes("21:00"));
  });

  it("短い施術でも最終受付は超えない", () => {
    // 10分の施術でも19:30より後は受け付けない
    const times = candidateStartTimes("2026-08-19", 10);
    const last = times[times.length - 1];
    expect(minutesToLabel(last)).toBe("19:30");
  });

  it("30分刻みで並ぶ", () => {
    const times = candidateStartTimes("2026-08-19", 60);
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBe(30);
    }
  });
});

describe("施術が占める枠", () => {
  it("60分は2枠", () => {
    expect(occupiedSlots(labelToMinutes("11:00"), 60)).toEqual([
      labelToMinutes("11:00"),
      labelToMinutes("11:30"),
    ]);
  });

  it("30分で割り切れない施術は切り上げる", () => {
    // 15分の施術でも、その30分枠は他の予約に使わせない
    expect(occupiedSlots(labelToMinutes("11:00"), 15)).toEqual([
      labelToMinutes("11:00"),
    ]);
    // 45分なら2枠（11:00-11:45 のあいだ、11:30の枠も塞ぐ）
    expect(occupiedSlots(labelToMinutes("11:00"), 45)).toEqual([
      labelToMinutes("11:00"),
      labelToMinutes("11:30"),
    ]);
  });

  it("150分は5枠", () => {
    expect(occupiedSlots(labelToMinutes("10:00"), 150)).toHaveLength(5);
  });
});
