import "dotenv/config";
import { prisma } from "../lib/prisma";
import { createReservation } from "../lib/reserve";
import { isClosedDay } from "../lib/schedule";
import { addDays, labelToMinutes, todayJst } from "../lib/time";

/**
 * 見学用のサンプル予約を入れる
 *
 * ポートフォリオとして管理画面を見てもらうとき、
 * 予約が0件だと何も伝わらないため。
 *
 * 使い方:
 *   npx tsx scripts/seed-demo.ts        # 今日から数日分を投入
 *   npx tsx scripts/seed-demo.ts clear  # 投入したものを消す
 */

const NAMES = [
  ["田中 美咲", "たなか みさき", "090-1234-5678"],
  ["佐藤 健一", "さとう けんいち", "080-2345-6789"],
  ["鈴木 由香", "すずき ゆか", "070-3456-7890"],
  ["高橋 翔太", "たかはし しょうた", "090-4567-8901"],
  ["伊藤 彩", "いとう あや", "080-5678-9012"],
  ["渡辺 大輔", "わたなべ だいすけ", "070-6789-0123"],
];

const NOTES = [
  "肩につくくらいの長さでお願いします。",
  "",
  "前回と同じ明るさで大丈夫です。",
  "",
  "毛先が傷んでいるのが気になります。",
  "",
];

/** 見学用データの目印。消すときに使う */
const DEMO_MARK = "demo";

async function clear() {
  const targets = await prisma.reservation.findMany({
    where: { customerEmail: { startsWith: `${DEMO_MARK}+` } },
    select: { id: true },
  });
  const ids = targets.map((t) => t.id);

  if (ids.length) {
    await prisma.reservationSlot.deleteMany({ where: { reservationId: { in: ids } } });
    await prisma.reservation.deleteMany({ where: { id: { in: ids } } });
  }
  console.log(`見学用の予約 ${ids.length} 件を削除しました`);
}

async function seed() {
  await clear();

  const stylists = await prisma.stylist.findMany({ orderBy: { sortOrder: "asc" } });
  const menus = await prisma.menu.findMany({ where: { active: true }, orderBy: { id: "asc" } });

  // 今日から順に、営業日を3日分
  const days: string[] = [];
  let d = todayJst();
  while (days.length < 3) {
    if (!isClosedDay(d)) days.push(d);
    d = addDays(d, 1);
  }

  const times = ["11:00", "13:00", "15:00", "16:30", "18:00", "19:00"];
  let n = 0;

  for (const date of days) {
    for (let i = 0; i < times.length; i++) {
      // 全部埋めると「空きがない」画面になってしまうので間引く
      if ((i + days.indexOf(date)) % 2 === 1) continue;

      const [name, kana, tel] = NAMES[n % NAMES.length];
      const menu = menus[n % menus.length];
      const stylist = stylists[n % stylists.length];

      const r = await createReservation({
        stylistId: stylist.id,
        menuId: menu.id,
        date,
        startMinutes: labelToMinutes(times[i]),
        customerName: name,
        customerKana: kana,
        customerTel: tel,
        customerEmail: `${DEMO_MARK}+${n}@example.com`,
        note: NOTES[n % NOTES.length] || undefined,
      });

      if (r.ok) {
        console.log(`  ${date} ${times[i]} ${name}（${menu.name} / ${stylist.name}）`);
        n++;
      }
    }
  }

  console.log(`\n見学用の予約 ${n} 件を作成しました`);
}

const main = process.argv[2] === "clear" ? clear : seed;

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
