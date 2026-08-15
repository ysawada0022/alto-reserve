/**
 * フォームの状態
 *
 * Server Action と同じファイルには置けない。
 * "use server" のファイルからexportできるのは非同期関数だけで、
 * 定数を混ぜるとビルドは通るのに実行時にundefinedになる。
 */

export type ConfirmState = {
  message: string;
  errors: Record<string, string>;
  /** 入力し直しのために保持する。エラー時に空欄へ戻さないため */
  values: Record<string, string>;
};

export const initialConfirmState: ConfirmState = {
  message: "",
  errors: {},
  values: {},
};
