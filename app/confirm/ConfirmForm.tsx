"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitReservation } from "./actions";
import { initialConfirmState, type ConfirmState } from "./form-state";
import styles from "./page.module.css";

type Context = {
  menuId: number;
  stylistId: number;
  date: string;
  startMinutes: number;
};

export function ConfirmForm({ context }: { context: Context }) {
  const [state, formAction] = useActionState<ConfirmState, FormData>(
    submitReservation,
    initialConfirmState,
  );

  const v = (k: string) => state.values[k] ?? "";
  const err = (k: string) => state.errors[k];

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state.message && (
        <p className={styles.alert} role="alert">
          {state.message}
        </p>
      )}

      {/* 選択内容はURLから受け取ったものをそのまま送る */}
      <input type="hidden" name="menuId" value={context.menuId} />
      <input type="hidden" name="stylistId" value={context.stylistId} />
      <input type="hidden" name="date" value={context.date} />
      <input type="hidden" name="startMinutes" value={context.startMinutes} />

      <Field label="お名前" htmlFor="customerName" required error={err("customerName")}>
        <input
          id="customerName"
          name="customerName"
          className={styles.control}
          autoComplete="name"
          defaultValue={v("customerName")}
        />
      </Field>

      <Field label="ふりがな" htmlFor="customerKana" error={err("customerKana")}>
        <input
          id="customerKana"
          name="customerKana"
          className={styles.control}
          defaultValue={v("customerKana")}
        />
      </Field>

      <Field label="お電話番号" htmlFor="customerTel" required error={err("customerTel")}>
        <input
          id="customerTel"
          name="customerTel"
          type="tel"
          className={styles.control}
          autoComplete="tel"
          placeholder="090-1234-5678"
          defaultValue={v("customerTel")}
        />
        <p className={styles.help}>
          当日ご連絡が必要になった場合に使用します。
        </p>
      </Field>

      <Field label="メールアドレス" htmlFor="customerEmail" error={err("customerEmail")}>
        <input
          id="customerEmail"
          name="customerEmail"
          type="email"
          className={styles.control}
          autoComplete="email"
          defaultValue={v("customerEmail")}
        />
      </Field>

      <Field label="ご要望" htmlFor="note" error={err("note")}>
        <textarea
          id="note"
          name="note"
          rows={5}
          className={`${styles.control} ${styles.textarea}`}
          placeholder="なりたいイメージ、髪のお悩みなどがあればご記入ください。"
          defaultValue={v("note")}
        />
      </Field>

      {/* 画面には出さず、機械にだけ見える入力欄 */}
      <div className={styles.trap} aria-hidden="true">
        <label htmlFor="website">ウェブサイト（入力しないでください）</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className={styles.agree}>
        <label className={styles.agreeLabel}>
          <input type="checkbox" name="agree" value="1" />
          <span>
            キャンセルは前日までにご連絡ください。10分以上遅れる場合、
            内容を変更させていただくことがあります。
          </span>
        </label>
        {err("agree") && <p className={styles.error}>{err("agree")}</p>}
      </div>

      <SubmitButton />
    </form>
  );
}

/** 送信中はボタンを止める。二重に押されると予約が2件できてしまう */
function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className={`btn ${styles.submit}`} disabled={pending}>
      {pending ? "送信中…" : "この内容で予約する"}
    </button>
  );
}

function Field({
  label,
  htmlFor,
  required,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={htmlFor} className={styles.label}>
        {label}
        {required && <span className={styles.required}>必須</span>}
      </label>
      {children}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
