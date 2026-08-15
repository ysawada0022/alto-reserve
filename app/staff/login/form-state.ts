/**
 * ログインフォームの状態
 *
 * "use server" のファイルからは非同期関数しかexportできないため分けている。
 */
export type LoginState = {
  message: string;
  /** 入力し直しのため、メールアドレスだけ保持する（パスワードは保持しない） */
  email: string;
};

export const initialLoginState: LoginState = { message: "", email: "" };
