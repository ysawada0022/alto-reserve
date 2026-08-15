import "dotenv/config";
import { prisma } from "../lib/prisma";
import { createReservation } from "../lib/reserve";
import { isClosedDay } from "../lib/schedule";
import { addDays, labelToMinutes, todayJst } from "../lib/time";

/**
 * 予約から表示までを通しで確認する
 *
 * 使い方: npx tsx scripts/e2e-check.ts [起動中のURL]
 * 作った予約は最後に削除する。
 */

const BASE = process.argv[2] ?? "http://127.0.0.1:3200";

async function main() {
  let date = addDays(todayJst(), 3);
  while (isClosedDay(date)) date = addDays(date, 1);

  const stylist = await prisma.stylist.findFirstOrThrow({ orderBy: { id: "asc" } });
  const menu = await prisma.menu.findFirstOrThrow({ where: { minutes: 60 } });
  const at = labelToMinutes("14:00");

  const result = await createReservation({
    stylistId: stylist.id,
    menuId: menu.id,
    date,
    startMinutes: at,
    customerName: "動作確認 花子",
    customerKana: "どうさかくにん はなこ",
    customerTel: "090-1111-2222",
    customerEmail: "test@example.com",
    note: "肩につくくらいの長さでお願いします。",
  });

  if (!result.ok) {
    console.log(`予約: 失敗（${result.reason}）${result.message}`);
    return;
  }
  console.log(`予約: 成功 ${result.code}（${date} 14:00 / ${stylist.name}）`);

  const get = async (path: string) => (await fetch(`${BASE}${path}`)).text();

  const lookup = await get(`/lookup?code=${result.code}`);
  console.log(`  照会ページ 氏名: ${lookup.includes("動作確認 花子") ? "表示" : "なし"}`);
  console.log(`  照会ページ 番号: ${lookup.includes(result.code) ? "表示" : "なし"}`);

  const done = await get(`/done?code=${result.code}`);
  console.log(`  完了ページ: ${done.includes("ご予約が完了しました") ? "OK" : "NG"}`);

  const dt = await get(`/datetime?menu=${menu.id}&stylist=${stylist.id}&date=${date}`);
  // 表は7日分あるため、日付と時刻を組にして確認する。
  // 時刻だけで探すと、別の日の同じ時刻に一致してしまう。
  const linkOf = (m: number) => `date=${date}&amp;time=${m}"`;
  console.log(`  14:00の枠: ${dt.includes(linkOf(at)) ? "まだ選べる（問題）" : "選べなくなった"}`);
  console.log(`  13:30の枠: ${dt.includes(linkOf(at - 30)) ? "まだ選べる（問題）" : "選べなくなった"}`);
  console.log(`  15:00の枠: ${dt.includes(linkOf(at + 60)) ? "選べる" : "選べない（問題）"}`);

  const staff = await get(`/staff?date=${date}`);
  console.log(`  管理画面（未ログイン）: ${staff.includes("スタッフログイン") ? "ログイン画面へ誘導" : "見えてしまう（問題）"}`);

  // 後始末
  await prisma.reservationSlot.deleteMany({ where: { reservationId: (await prisma.reservation.findUniqueOrThrow({ where: { code: result.code } })).id } });
  await prisma.reservation.delete({ where: { code: result.code } });
  console.log("\n確認用の予約を削除しました");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
