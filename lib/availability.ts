import { prisma } from "./prisma";
import { candidateStartTimes, occupiedSlots, SLOT_MINUTES } from "./schedule";
import { jstToUtc, minutesToLabel, type DateStr } from "./time";

/**
 * 空き枠の算出
 *
 * 次の3つを除いた時刻を「予約できる」とする。
 *   1. 既に予約が入っている枠
 *   2. 休止枠（休憩・研修など）に重なる枠
 *   3. すでに過ぎた時刻
 */

export type Slot = {
  /** "11:30" */
  label: string;
  /** 0時からの分 */
  minutes: number;
  available: boolean;
};

/** 予約受付の締切（分）。直前の予約は受け付けない */
const LEAD_TIME_MINUTES = 60;

export async function getDayAvailability(
  stylistId: number,
  date: DateStr,
  menuMinutes: number,
  now: Date = new Date(),
): Promise<Slot[]> {
  const candidates = candidateStartTimes(date, menuMinutes);
  if (candidates.length === 0) return [];

  // その日の範囲をUTCで求める
  const dayStart = jstToUtc(date, 0);
  const dayEnd = jstToUtc(date, 24 * 60);

  const [takenSlots, blocks] = await Promise.all([
    prisma.reservationSlot.findMany({
      where: { stylistId, slotAt: { gte: dayStart, lt: dayEnd } },
      select: { slotAt: true },
    }),
    prisma.block.findMany({
      where: {
        OR: [{ stylistId }, { stylistId: null }],
        startAt: { lt: dayEnd },
        endAt: { gt: dayStart },
      },
      select: { startAt: true, endAt: true },
    }),
  ]);

  const taken = new Set(takenSlots.map((s) => s.slotAt.getTime()));

  const earliest = now.getTime() + LEAD_TIME_MINUTES * 60_000;

  return candidates.map((minutes) => {
    // この施術が占める枠すべてが空いていて初めて予約できる
    const slots = occupiedSlots(minutes, menuMinutes);

    const free = slots.every((m) => {
      const at = jstToUtc(date, m);

      if (taken.has(at.getTime())) return false;

      const slotEnd = at.getTime() + SLOT_MINUTES * 60_000;
      const blocked = blocks.some(
        (b) => b.startAt.getTime() < slotEnd && b.endAt.getTime() > at.getTime(),
      );
      if (blocked) return false;

      return true;
    });

    const notTooSoon = jstToUtc(date, minutes).getTime() >= earliest;

    return {
      label: minutesToLabel(minutes),
      minutes,
      available: free && notTooSoon,
    };
  });
}

/** 日付ごとに「空きがあるか」だけを返す（カレンダー表示用） */
export async function getMonthAvailability(
  stylistId: number,
  dates: DateStr[],
  menuMinutes: number,
  now: Date = new Date(),
): Promise<Record<DateStr, boolean>> {
  const out: Record<DateStr, boolean> = {};

  // 日付ごとに問い合わせると往復が増えるので、まとめて取る
  const results = await Promise.all(
    dates.map((d) => getDayAvailability(stylistId, d, menuMinutes, now)),
  );

  dates.forEach((d, i) => {
    out[d] = results[i].some((s) => s.available);
  });

  return out;
}
