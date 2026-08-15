"use server";

import { redirect } from "next/navigation";
import { createReservation } from "@/lib/reserve";
import type { ConfirmState } from "./form-state";

/**
 * 予約の確定
 *
 * 入力の検証はここで行い、空きの確認と登録は createReservation に任せる。
 * 「空いているか」を画面側で判断してしまうと、送信までの数秒で
 * 埋まった場合に二重予約になるため。
 */

export async function submitReservation(
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();

  const values = {
    customerName: get("customerName"),
    customerKana: get("customerKana"),
    customerTel: get("customerTel"),
    customerEmail: get("customerEmail"),
    note: get("note"),
  };

  const context = {
    menuId: Number(get("menuId")),
    stylistId: Number(get("stylistId")),
    date: get("date"),
    startMinutes: Number(get("startMinutes")),
  };

  // 画面に見せない入力欄。人間は埋めないので、値があれば機械とみなす
  if (get("website")) {
    redirect("/done?code=DUMMY");
  }

  const errors: Record<string, string> = {};

  if (!values.customerName) {
    errors.customerName = "お名前をご入力ください。";
  } else if (values.customerName.length > 50) {
    errors.customerName = "お名前は50文字以内でご入力ください。";
  }

  if (!values.customerTel) {
    errors.customerTel = "お電話番号をご入力ください。";
  } else if (!/^[0-9\-+()\s]{10,20}$/.test(values.customerTel)) {
    errors.customerTel = "お電話番号の形式をご確認ください。";
  }

  if (
    values.customerEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.customerEmail)
  ) {
    errors.customerEmail = "メールアドレスの形式をご確認ください。";
  }

  if (values.note.length > 500) {
    errors.note = "ご要望は500文字以内でご入力ください。";
  }

  if (!formData.get("agree")) {
    errors.agree = "ご予約の注意事項への同意が必要です。";
  }

  if (Object.keys(errors).length > 0) {
    return { message: "入力内容をご確認ください。", errors, values };
  }

  const result = await createReservation({ ...context, ...values });

  if (!result.ok) {
    return {
      message: result.message,
      // 空きが埋まった場合は入力の誤りではないので、項目別のエラーは出さない
      errors: {},
      values,
    };
  }

  redirect(`/done?code=${result.code}`);
}
