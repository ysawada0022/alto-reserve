import { randomBytes } from "node:crypto";
import { prisma } from "./prisma";
import { candidateStartTimes, occupiedSlots } from "./schedule";
import { jstToUtc, type DateStr } from "./time";

/**
 * 予約の確定
 *
 * 「空きを確認してから登録する」だけでは、同時に2件来たときに
 * 両方が「空いている」と判定して二重予約になる。
 * 施術が占める枠を reservation_slots に登録し、
 * (スタイリスト, 時刻) の一意制約でDBに弾かせる。
 *
 * トランザクションで包んでいるので、途中で重なりが判明した場合は
 * 予約本体ごと取り消される。
 */

export type ReserveInput = {
  stylistId: number;
  menuId: number;
  date: DateStr;
  startMinutes: number;
  customerName: string;
  customerKana?: string;
  customerTel: string;
  customerEmail?: string;
  note?: string;
};

export type ReserveResult =
  | { ok: true; code: string }
  | { ok: false; reason: "taken" | "invalid" | "closed"; message: string };

/** MySQLの一意制約違反 */
const DUPLICATE_ENTRY = "P2002";

function generateCode(): string {
  // 見間違えやすい文字（0/O、1/I）を除く
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = randomBytes(8);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export async function createReservation(
  input: ReserveInput,
): Promise<ReserveResult> {
  const menu = await prisma.menu.findFirst({
    where: { id: input.menuId, active: true },
  });
  const stylist = await prisma.stylist.findFirst({
    where: { id: input.stylistId, active: true },
  });

  if (!menu || !stylist) {
    return { ok: false, reason: "invalid", message: "メニューまたはスタイリストが選ばれていません。" };
  }

  // 営業時間・定休日の確認。画面側でも絞っているが、
  // 直接POSTされた場合に備えてここでも確認する。
  const allowed = candidateStartTimes(input.date, menu.minutes);
  if (!allowed.includes(input.startMinutes)) {
    return { ok: false, reason: "closed", message: "その時間は受け付けていません。" };
  }

  const startAt = jstToUtc(input.date, input.startMinutes);
  const endAt = new Date(startAt.getTime() + menu.minutes * 60_000);
  const slots = occupiedSlots(input.startMinutes, menu.minutes);

  try {
    const reservation = await prisma.$transaction(async (tx) => {
      const created = await tx.reservation.create({
        data: {
          code: generateCode(),
          stylistId: input.stylistId,
          menuId: input.menuId,
          startAt,
          endAt,
          customerName: input.customerName,
          customerKana: input.customerKana || null,
          customerTel: input.customerTel,
          customerEmail: input.customerEmail || null,
          note: input.note || null,
        },
      });

      // 枠を1つずつ登録する。重なっていればここで一意制約に触れて失敗する。
      // createMany だと一部だけ入る可能性があるため使わない。
      for (const m of slots) {
        await tx.reservationSlot.create({
          data: {
            stylistId: input.stylistId,
            slotAt: jstToUtc(input.date, m),
            reservationId: created.id,
          },
        });
      }

      return created;
    });

    return { ok: true, code: reservation.code };
  } catch (e) {
    const code = (e as { code?: string }).code;

    if (code === DUPLICATE_ENTRY) {
      // ほぼ同時に別の予約が入った場合。利用者には空きが埋まったことだけ伝える。
      return {
        ok: false,
        reason: "taken",
        message: "申し訳ありません。ちょうど同じ時間に別のご予約が入りました。別の時間をお選びください。",
      };
    }

    throw e;
  }
}

/** 予約番号で照会する */
export async function findReservationByCode(code: string) {
  return prisma.reservation.findUnique({
    where: { code: code.toUpperCase() },
    include: { stylist: true, menu: true },
  });
}
