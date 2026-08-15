import "dotenv/config";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "./prisma";
import { createReservation } from "./reserve";
import { getDayAvailability } from "./availability";
import { labelToMinutes } from "./time";

/**
 * 実際のデータベースに対して、重なる予約が入らないことを確かめる。
 *
 * このアプリで一番壊れてはいけないのが二重予約なので、
 * 単体テストではなく本物のDBで確認する。
 * 一意制約が効いているかは、DBを通さないと分からないため。
 */

const DATE = "2027-03-10"; // 水曜。テスト専用に十分先の日付を使う
const NOW = new Date("2027-03-01T00:00:00Z"); // 予約受付の締切に引っかからないよう固定

let stylistId: number;
let menu60: number;
let menu15: number;

async function clearTestData() {
  // このテストが作った予約だけ消す（初期データは残す）
  const targets = await prisma.reservation.findMany({
    where: { startAt: { gte: new Date("2027-03-01"), lt: new Date("2027-04-01") } },
    select: { id: true },
  });
  const ids = targets.map((t) => t.id);
  if (ids.length) {
    await prisma.reservationSlot.deleteMany({ where: { reservationId: { in: ids } } });
    await prisma.reservation.deleteMany({ where: { id: { in: ids } } });
  }
}

beforeEach(async () => {
  const stylist = await prisma.stylist.findFirstOrThrow({ orderBy: { id: "asc" } });
  stylistId = stylist.id;

  menu60 = (await prisma.menu.findFirstOrThrow({ where: { minutes: 60 } })).id;
  menu15 = (await prisma.menu.findFirstOrThrow({ where: { minutes: 15 } })).id;

  await clearTestData();
});

afterAll(async () => {
  await clearTestData();
  await prisma.$disconnect();
});

const base = {
  customerName: "テスト太郎",
  customerTel: "03-0000-0000",
};

describe("予約の作成", () => {
  it("空いていれば予約できる", async () => {
    const r = await createReservation({
      ...base,
      stylistId,
      menuId: menu60,
      date: DATE,
      startMinutes: labelToMinutes("13:00"),
    });

    expect(r.ok).toBe(true);
  });

  it("同じスタイリスト・同じ時刻は2件目が弾かれる", async () => {
    const at = labelToMinutes("14:00");

    const first = await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE, startMinutes: at,
    });
    const second = await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE, startMinutes: at,
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe("taken");
  });

  it("施術時間が重なる予約も弾かれる", async () => {
    // 13:00から60分 → 13:00と13:30の枠を押さえる。
    // 13:30開始は重なるので入れない。
    await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE,
      startMinutes: labelToMinutes("15:00"),
    });

    const overlap = await createReservation({
      ...base, stylistId, menuId: menu15, date: DATE,
      startMinutes: labelToMinutes("15:30"),
    });

    expect(overlap.ok).toBe(false);
    if (!overlap.ok) expect(overlap.reason).toBe("taken");
  });

  it("終了直後の時刻は予約できる", async () => {
    await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE,
      startMinutes: labelToMinutes("16:00"),
    });

    const next = await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE,
      startMinutes: labelToMinutes("17:00"),
    });

    expect(next.ok).toBe(true);
  });

  it("別のスタイリストなら同じ時刻でも予約できる", async () => {
    const others = await prisma.stylist.findMany({ orderBy: { id: "asc" }, take: 2 });
    expect(others).toHaveLength(2);

    const at = labelToMinutes("18:00");

    const a = await createReservation({
      ...base, stylistId: others[0].id, menuId: menu60, date: DATE, startMinutes: at,
    });
    const b = await createReservation({
      ...base, stylistId: others[1].id, menuId: menu60, date: DATE, startMinutes: at,
    });

    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
  });

  it("同時に送信されても1件しか通らない", async () => {
    // ここが本題。事前確認だけの実装なら両方成功してしまう。
    const at = labelToMinutes("12:00");

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        createReservation({
          ...base, stylistId, menuId: menu60, date: DATE, startMinutes: at,
        }),
      ),
    );

    const ok = results.filter((r) => r.ok);
    expect(ok).toHaveLength(1);

    // DBにも1件だけ
    const slots = await prisma.reservationSlot.count({
      where: { stylistId, slotAt: new Date(Date.UTC(2027, 2, 10, 3, 0)) }, // JST12:00
    });
    expect(slots).toBe(1);
  });

  it("定休日は受け付けない", async () => {
    // 2027-03-09 は火曜
    const r = await createReservation({
      ...base, stylistId, menuId: menu60, date: "2027-03-09",
      startMinutes: labelToMinutes("13:00"),
    });

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("closed");
  });

  it("最終受付より後は受け付けない", async () => {
    const r = await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE,
      startMinutes: labelToMinutes("20:00"),
    });

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("closed");
  });
});

describe("空き枠の表示", () => {
  it("予約が入った枠は選べなくなる", async () => {
    const at = labelToMinutes("13:00");

    const before = await getDayAvailability(stylistId, DATE, 60, NOW);
    expect(before.find((s) => s.minutes === at)?.available).toBe(true);

    await createReservation({
      ...base, stylistId, menuId: menu60, date: DATE, startMinutes: at,
    });

    const after = await getDayAvailability(stylistId, DATE, 60, NOW);
    expect(after.find((s) => s.minutes === at)?.available).toBe(false);
    // 重なる12:30も選べなくなる（12:30開始・60分は13:00の枠を使うため）
    expect(after.find((s) => s.minutes === labelToMinutes("12:30"))?.available).toBe(false);
  });

  it("定休日は枠が出ない", async () => {
    const slots = await getDayAvailability(stylistId, "2027-03-09", 60, NOW);
    expect(slots).toEqual([]);
  });
});
