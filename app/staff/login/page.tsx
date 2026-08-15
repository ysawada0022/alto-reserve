import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "スタッフログイン" };

export default async function LoginPage() {
  // ログイン済みならフォームを見せる必要がない
  if (await getSessionUser()) redirect("/staff");

  return (
    <div className="container">
      <div className={styles.wrap}>
        <h1 className={styles.title}>スタッフログイン</h1>
        <p className={styles.lead}>予約の確認・変更を行う画面です。</p>
        <LoginForm />
        <p className={styles.note}>
          ※ ポートフォリオ用の架空サロンです。ご覧になる方向けのログイン情報は
          制作の詳細ページに記載しています。
        </p>
      </div>
    </div>
  );
}
