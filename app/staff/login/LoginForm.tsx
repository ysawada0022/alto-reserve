"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitLogin } from "./actions";
import { initialLoginState, type LoginState } from "./form-state";
import styles from "./page.module.css";

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(
    submitLogin,
    initialLoginState,
  );

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state.message && (
        <p className={styles.alert} role="alert">
          {state.message}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="email" className={styles.label}>
          メールアドレス
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className={styles.control}
          autoComplete="username"
          defaultValue={state.email}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="password" className={styles.label}>
          パスワード
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className={styles.control}
          autoComplete="current-password"
        />
      </div>

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`btn ${styles.submit}`} disabled={pending}>
      {pending ? "確認中…" : "ログイン"}
    </button>
  );
}
