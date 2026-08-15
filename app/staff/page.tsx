import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  addDays,
  formatJstDate,
  jstToUtc,
  todayJst,
  utcToJstTime,
} from "@/lib/time";
import { submitLogout, updateStatus } from "./actions";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "予約一覧" };

const STATUS = [
  { value: "BOOKED", label: "予約済み" },
  { value: "VISITED", label: "来店済み" },
  { value: "CANCELLED", label: "キャンセル" },
  { value: "NO_SHOW", label: "無断キャンセル" },
] as const;

type Props = { searchParams: Promise<{ date?: string }> };

export default async function StaffPage({ searchParams }: Props) {
  const user = await getSessionUser();
  if (!user) redirect("/staff/login");

  const { date: dateParam } = await searchParams;
  const today = todayJst();
  const date = dateParam ?? today;

  const [reservations, stylists] = await Promise.all([
    prisma.reservation.findMany({
      where: {
        startAt: { gte: jstToUtc(date, 0), lt: jstToUtc(date, 24 * 60) },
      },
      include: { stylist: true, menu: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.stylist.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  // キャンセル済みを除いた件数。当日の実質的な来店予定数として使う
  const activeCount = reservations.filter(
    (r) => r.status === "BOOKED" || r.status === "VISITED",
  ).length;

  const sales = reservations
    .filter((r) => r.status === "VISITED")
    .reduce((sum, r) => sum + r.menu.price, 0);

  return (
    <div className="container">
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>予約一覧</h1>
          <p className={styles.user}>{user.name} さんでログイン中</p>
        </div>

        <form action={submitLogout}>
          <button type="submit" className={styles.logout}>
            ログアウト
          </button>
        </form>
      </header>

      <nav className={styles.dates} aria-label="表示する日">
        <Link href={`/staff?date=${addDays(date, -1)}`} className={styles.dateBtn}>
          &larr; 前日
        </Link>
        <span className={styles.dateNow}>{formatJstDate(date)}</span>
        <Link href={`/staff?date=${addDays(date, 1)}`} className={styles.dateBtn}>
          翌日 &rarr;
        </Link>
        {date !== today && (
          <Link href="/staff" className={styles.todayBtn}>
            今日に戻る
          </Link>
        )}
      </nav>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statLabel}>ご予約</span>
          <strong className={styles.statValue}>{activeCount}</strong>
          <span className={styles.statUnit}>件</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>来店済みの売上</span>
          <strong className={styles.statValue}>¥{sales.toLocaleString()}</strong>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>スタイリスト</span>
          <strong className={styles.statValue}>{stylists.length}</strong>
          <span className={styles.statUnit}>名</span>
        </div>
      </div>

      {reservations.length === 0 ? (
        <p className={styles.empty}>この日のご予約はありません。</p>
      ) : (
        <ul className={styles.list}>
          {reservations.map((r) => (
            <li key={r.id} className={styles.item} data-status={r.status}>
              <div className={styles.time}>
                <strong>{utcToJstTime(r.startAt)}</strong>
                <span className={styles.timeEnd}>
                  〜{utcToJstTime(r.endAt)}
                </span>
              </div>

              <div className={styles.body}>
                <p className={styles.customer}>
                  {r.customerName} 様
                  {r.customerKana && (
                    <span className={styles.kana}>（{r.customerKana}）</span>
                  )}
                </p>
                <p className={styles.meta}>
                  {r.menu.name}／{r.stylist.name}／¥
                  {r.menu.price.toLocaleString()}
                </p>
                <p className={styles.contact}>
                  <a href={`tel:${r.customerTel}`}>{r.customerTel}</a>
                  <span className={styles.code}>{r.code}</span>
                </p>
                {r.note && <p className={styles.note}>{r.note}</p>}
              </div>

              <form action={updateStatus} className={styles.statusForm}>
                <input type="hidden" name="id" value={r.id} />
                <label className="u-visually-hidden" htmlFor={`status-${r.id}`}>
                  {r.customerName}様の状態
                </label>
                <select
                  id={`status-${r.id}`}
                  name="status"
                  defaultValue={r.status}
                  className={styles.select}
                >
                  {STATUS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className={styles.apply}>
                  変更
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <p className={styles.hint}>
        キャンセルに変更すると、その時間の枠が解放され、別のお客様がご予約できるようになります。
      </p>
    </div>
  );
}
