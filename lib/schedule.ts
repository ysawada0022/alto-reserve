import { jstDayOfWeek, labelToMinutes, nthWeekdayOfMonth, type DateStr } from "./time";

/**
 * 営業時間と定休日
 *
 * ALTOのサイト（index.html）の記載に合わせている。
 *   平日   11:00 - 21:00（最終受付 19:30）
 *   土日祝 10:00 - 20:00
 *   定休日 毎週火曜日・第3月曜日
 *
 * 祝日の判定は外部データが要るため、この規模では扱わない。
 * 実案件では祝日APIか手動の休業日登録を足すことになる。
 */

/** 予約枠の刻み（分） */
export const SLOT_MINUTES = 30;

/** 何日先まで予約を受け付けるか */
export const BOOKABLE_DAYS = 60;

type OpenHours = {
  /** 開店（0時からの分） */
  open: number;
  /** 閉店 */
  close: number;
  /** 最終受付。これより後に始まる施術は受け付けない */
  lastOrder: number;
};

const WEEKDAY: OpenHours = {
  open: labelToMinutes("11:00"),
  close: labelToMinutes("21:00"),
  lastOrder: labelToMinutes("19:30"),
};

const WEEKEND: OpenHours = {
  open: labelToMinutes("10:00"),
  close: labelToMinutes("20:00"),
  lastOrder: labelToMinutes("18:30"),
};

/** 定休日か（火曜、または第3月曜） */
export function isClosedDay(date: DateStr): boolean {
  const dow = jstDayOfWeek(date);

  if (dow === 2) return true; // 火曜
  if (dow === 1 && nthWeekdayOfMonth(date) === 3) return true; // 第3月曜

  return false;
}

/** その日の営業時間。定休日なら null */
export function openHoursOf(date: DateStr): OpenHours | null {
  if (isClosedDay(date)) return null;

  const dow = jstDayOfWeek(date);
  return dow === 0 || dow === 6 ? WEEKEND : WEEKDAY;
}

/**
 * その日に取りうる開始時刻の一覧（分）
 *
 * 所要時間ぶん閉店までに終わらない時刻は最初から除く。
 * 「選べたのに次の画面でエラー」を避けるため、選択肢の段階で落とす。
 */
export function candidateStartTimes(date: DateStr, menuMinutes: number): number[] {
  const hours = openHoursOf(date);
  if (!hours) return [];

  const out: number[] = [];

  for (let t = hours.open; t <= hours.lastOrder; t += SLOT_MINUTES) {
    if (t + menuMinutes <= hours.close) {
      out.push(t);
    }
  }

  return out;
}

/**
 * 施術が占める30分枠の開始時刻を並べる
 *
 * 例：11:00開始・60分 → [11:00, 11:30]
 * 30分で割り切れないメニュー（15分など）は、切り上げて枠を押さえる。
 * 施術中に別の予約を入れられないようにするため。
 */
export function occupiedSlots(startMinutes: number, menuMinutes: number): number[] {
  const count = Math.ceil(menuMinutes / SLOT_MINUTES);
  return Array.from({ length: count }, (_, i) => startMinutes + i * SLOT_MINUTES);
}
