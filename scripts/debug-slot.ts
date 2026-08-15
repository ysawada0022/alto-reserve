import "dotenv/config";
import { prisma } from "../lib/prisma";
import { createReservation } from "../lib/reserve";
import { getDayAvailability } from "../lib/availability";
import { isClosedDay } from "../lib/schedule";
import { addDays, labelToMinutes, todayJst } from "../lib/time";

/** 予約後に空き枠が閉じるかを、DB・ロジック・HTMLの3段階で確かめる */

const BASE = process.argv[2] ?? "http://127.0.0.1:3200";

async function main() {
  let date = addDays(todayJst(), 4);
  while (isClosedDay(date)) date = addDays(date, 1);

  const stylist = await prisma.stylist.findFirstOrThrow({ orderBy: { id: "asc" } });
  const menu = await prisma.menu.findFirstOrThrow({ where: { minutes: 60 } });
  const at = labelToMinutes("14:00");

  const r = await createReservation({
    stylistId: stylist.id, menuId: menu.id, date, startMinutes: at,
    customerName: "枠確認", customerTel: "090-0000-0000",
  });
  if (!r.ok) { console.log("予約できず:", r.reason); return; }

  // 1. DBに枠が入っているか
  const slots = await prisma.reservationSlot.findMany({
    where: { stylistId: stylist.id },
    orderBy: { slotAt: "asc" },
  });
  console.log("1) DBの枠:", slots.map((s) => s.slotAt.toISOString()).join(", "));

  // 2. ロジックが閉じると判断するか
  const avail = await getDayAvailability(stylist.id, date, menu.minutes);
  const target = avail.find((s) => s.minutes === at);
  console.log(`2) ロジック 14:00: ${target ? (target.available ? "空き（問題）" : "満席") : "候補になし"}`);

  // 3. HTMLに予約リンクが残っているか
  const html = await (await fetch(`${BASE}/datetime?menu=${menu.id}&stylist=${stylist.id}&date=${date}`)).text();
  // 表は7日分あるため、日付と時刻の組で確認する（時刻だけだと他の日に一致してしまう）
  const link = `date=${date}&amp;time=${at}"`;
  console.log(`3) HTML この日の14:00: ${html.includes(link) ? "残っている（問題）" : "消えている"}`);
  const other = `date=${date}&amp;time=${at + 60}"`;
  console.log(`   この日の15:00（空きのはず）: ${html.includes(other) ? "あり" : "無い（問題）"}`);
  const idx = html.indexOf(`&amp;date=${date}`);
  console.log("   HTML断片:", html.slice(Math.max(0, idx - 60), idx + 120).replace(/\s+/g, " "));

  await prisma.reservationSlot.deleteMany({ where: { reservationId: (await prisma.reservation.findUniqueOrThrow({ where: { code: r.code } })).id } });
  await prisma.reservation.delete({ where: { code: r.code } });
  console.log("\n後始末しました");
}

main().catch(console.error).finally(() => prisma.$disconnect());
