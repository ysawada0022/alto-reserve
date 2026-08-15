import Link from "next/link";
import { notFound } from "next/navigation";
import { findReservationByCode } from "@/lib/reserve";
import { formatJstDate, utcToJstDateStr, utcToJstTime } from "@/lib/time";
import { Steps } from "@/components/Steps";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "ご予約が完了しました" };

type Props = { searchParams: Promise<{ code?: string }> };

export default async function DonePage({ searchParams }: Props) {
  const { code } = await searchParams;
  if (!code) notFound();

  const reservation = await findReservationByCode(code);
  if (!reservation) notFound();

  const date = utcToJstDateStr(reservation.startAt);

  return (
    <div className="container">
      <Steps current={4} />

      <div className={styles.done}>
        <p className={styles.badge}>ご予約が完了しました</p>
        <h1 className={styles.title}>
          {formatJstDate(date)} {utcToJstTime(reservation.startAt)}
        </h1>
        <p className={styles.lead}>
          {reservation.customerName} 様のご予約を承りました。
          <br />
          当日はお気をつけてお越しください。
        </p>

        <div className={styles.codeBox}>
          <span className={styles.codeLabel}>予約番号</span>
          <strong className={styles.code}>{reservation.code}</strong>
          <span className={styles.codeNote}>
            内容の確認に必要です。控えておいてください。
          </span>
        </div>

        <dl className={styles.detail}>
          <div>
            <dt>メニュー</dt>
            <dd>
              {reservation.menu.name}（約{reservation.menu.minutes}分 / ¥
              {reservation.menu.price.toLocaleString()}）
            </dd>
          </div>
          <div>
            <dt>担当</dt>
            <dd>
              {reservation.stylist.name}（{reservation.stylist.role}）
            </dd>
          </div>
          <div>
            <dt>終了予定</dt>
            <dd>{utcToJstTime(reservation.endAt)} 頃</dd>
          </div>
        </dl>

        <p className={styles.note}>
          ※ このサイトはポートフォリオ用に制作した架空のサロンです。
          確認メールは送信されません。
        </p>

        <div className={styles.actions}>
          <Link href={`/lookup?code=${reservation.code}`} className="btn btn--ghost">
            予約の確認へ
          </Link>
        </div>
      </div>
    </div>
  );
}
