"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser, logout } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * 予約の状態を変更する
 *
 * ログインの確認をここでも行う。画面側で隠していても、
 * Server Action は直接呼び出せてしまうため。
 */
export async function updateStatus(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/staff/login");

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));

  const allowed = ["BOOKED", "VISITED", "CANCELLED", "NO_SHOW"];
  if (!id || !allowed.includes(status)) return;

  await prisma.$transaction(async (tx) => {
    await tx.reservation.update({
      where: { id },
      data: { status: status as never },
    });

    // キャンセルされた予約は枠を解放する。
    // 残したままだと、その時間が埋まったままになり誰も予約できない。
    if (status === "CANCELLED") {
      await tx.reservationSlot.deleteMany({ where: { reservationId: id } });
    }
  });

  revalidatePath("/staff");
}

export async function submitLogout() {
  await logout();
  redirect("/staff/login");
}
