"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import type { LoginState } from "./form-state";

export async function submitLogin(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { message: "メールアドレスとパスワードをご入力ください。", email };
  }

  const result = await login(email, password);

  if (!result.ok) {
    // どちらが違うかは伝えない。登録済みのメールアドレスを
    // 総当たりで探されるのを防ぐため。
    return { message: result.message, email };
  }

  redirect("/staff");
}
