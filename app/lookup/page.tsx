import Link from "next/link";
import { findReservationByCode } from "@/lib/reserve";
import { formatJstDate, utcToJstDateStr, utcToJstTime } from "@/lib/time";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "予約の確認" };

const STATUS_LABEL: Record<string, string> = {
  BOOKED: "ご予約済み",
  VISITED: "ご来店済み",
  CANCELLED: "キャンセル済み",
  NO_SHOW: "ご来店がありませんでした",
};

type Props = { searchParams: Promise<{ code?: string }> };

export default async function LookupPage({ searchParams }: Props) {
  const { code } = await searchParams;

  // 予約番号は8桁のランダムな文字列。総当たりされないよう、
  // 実案件では試行回数の制限や電話番号との組み合わせを足すことになる。
  const reservation = code ? await findReservationByCode(code) : null;
  const notFound = Boolean(code) && !reservation;

  return (
    <div className="container">
      <header className={styles.head}>
        <h1 className={styles.title}>予約の確認</h1>
        <p className={styles.lead}>
          ご予約時にお伝えした予約番号をご入力ください。
        </p>
      </header>

      <form action="/lookup" method="get" className={styles.form}>
        <label htmlFor="code" className={styles.label}>
          予約番号
        </label>
        <div className={styles.row}>
          <input
            id="code"
            name="code"
            className={styles.control}
            defaultValue={code ?? ""}
            placeholder="例：K7M2XQ4P"
            autoComplete="off"
            maxLength={12}
          />
          <button type="submit" className="btn">
            確認する
          </button>
        </div>
      </form>

      {notFound && (
        <p className={styles.alert} role="alert">
          その予約番号のご予約は見つかりませんでした。番号をご確認ください。
        </p>
      )}

      {reservation && (
        <div className={styles.result}>
          <p className={styles.status} data-status={reservation.status}>
            {STATUS_LABEL[reservation.status] ?? reservation.status}
          </p>

          <p className={styles.when}>
            {formatJstDate(utcToJstDateStr(reservation.startAt))}{" "}
            {utcToJstTime(reservation.startAt)}
            <span className={styles.until}>
              〜 {utcToJstTime(reservation.endAt)} 頃
            </span>
          </p>

          <dl className={styles.detail}>
            <div>
              <dt>お名前</dt>
              <dd>{reservation.customerName} 様</dd>
            </div>
            <div>
              <dt>メニュー</dt>
              <dd>
                {reservation.menu.name}（¥
                {reservation.menu.price.toLocaleString()}）
              </dd>
            </div>
            <div>
              <dt>担当</dt>
              <dd>{reservation.stylist.name}</dd>
            </div>
            <div>
              <dt>予約番号</dt>
              <dd className={styles.code}>{reservation.code}</dd>
            </div>
          </dl>

          <p className={styles.note}>
            変更・キャンセルはお電話でご連絡ください。
            <br />
            ※ 架空のサロンのため、実際の電話受付はありません。
          </p>
        </div>
      )}

      <p className={styles.backLink}>
        <Link href="/">新しくご予約する</Link>
      </p>
    </div>
  );
}
