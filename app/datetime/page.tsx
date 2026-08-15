import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDayAvailability } from "@/lib/availability";
import { BOOKABLE_DAYS } from "@/lib/schedule";
import { addDays, formatJstDate, todayJst } from "@/lib/time";
import { Steps } from "@/components/Steps";
import styles from "./page.module.css";

/** 空き状況は常に最新を見せる必要があるため、キャッシュしない */
export const dynamic = "force-dynamic";

export const metadata = { title: "日時を選ぶ" };

type Props = {
  searchParams: Promise<{ menu?: string; stylist?: string; date?: string }>;
};

/** 一度に見せる日数 */
const WINDOW = 7;

export default async function DateTimePage({ searchParams }: Props) {
  const sp = await searchParams;
  const menuId = Number(sp.menu);
  const stylistId = Number(sp.stylist);

  if (!menuId || !stylistId) notFound();

  const [menu, stylist] = await Promise.all([
    prisma.menu.findFirst({ where: { id: menuId, active: true } }),
    prisma.stylist.findFirst({ where: { id: stylistId, active: true } }),
  ]);

  if (!menu || !stylist) notFound();

  const today = todayJst();
  const limit = addDays(today, BOOKABLE_DAYS);

  // 表示開始日。範囲外を指定されたら今日に戻す
  const requested = sp.date ?? today;
  const start = requested >= today && requested <= limit ? requested : today;

  const dates = Array.from({ length: WINDOW }, (_, i) => addDays(start, i));

  // 7日分をまとめて取る。日付ごとに画面遷移させると、
  // 空きを探すのに何度も往復させることになる。
  const days = await Promise.all(
    dates.map(async (date) => ({
      date,
      slots: await getDayAvailability(stylistId, date, menu.minutes),
    })),
  );

  const prevStart = addDays(start, -WINDOW);
  const nextStart = addDays(start, WINDOW);
  const canPrev = prevStart >= today;
  const canNext = nextStart <= limit;

  const base = `/datetime?menu=${menuId}&stylist=${stylistId}`;

  // 表示する時刻の行。日によって営業時間が違うので、全日の和を取る
  const allTimes = Array.from(
    new Set(days.flatMap((d) => d.slots.map((s) => s.minutes))),
  ).sort((a, b) => a - b);

  return (
    <div className="container">
      <Steps current={2} />

      <header className={styles.head}>
        <Link href={`/stylist?menu=${menuId}`} className={styles.back}>
          &larr; スタイリストを選び直す
        </Link>
        <h1 className={styles.title}>ご希望の日時をお選びください</h1>
        <p className={styles.selected}>
          <span className={styles.selectedLabel}>選択中</span>
          {menu.name}（約{menu.minutes}分） / {stylist.name}
        </p>
      </header>

      <nav className={styles.pager} aria-label="表示する週">
        {canPrev ? (
          <Link href={`${base}&date=${prevStart}`} className={styles.pagerBtn}>
            &larr; 前の7日
          </Link>
        ) : (
          <span className={`${styles.pagerBtn} ${styles.pagerOff}`}>&larr; 前の7日</span>
        )}

        <span className={styles.pagerRange}>
          {formatJstDate(dates[0])} 〜 {formatJstDate(dates[dates.length - 1])}
        </span>

        {canNext ? (
          <Link href={`${base}&date=${nextStart}`} className={styles.pagerBtn}>
            次の7日 &rarr;
          </Link>
        ) : (
          <span className={`${styles.pagerBtn} ${styles.pagerOff}`}>次の7日 &rarr;</span>
        )}
      </nav>

      {allTimes.length === 0 ? (
        <p className={styles.empty}>
          この期間に空きがありません。別の週をご覧ください。
        </p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="u-visually-hidden">
              日付ごとの空き状況。○は予約可能、×は満席、休は定休日です。
            </caption>
            <thead>
              <tr>
                <th scope="col" className={styles.timeHead}>
                  時間
                </th>
                {days.map((d) => (
                  <th key={d.date} scope="col" className={styles.dayHead}>
                    {formatJstDate(d.date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allTimes.map((minutes) => (
                <tr key={minutes}>
                  <th scope="row" className={styles.timeCell}>
                    {String(Math.floor(minutes / 60)).padStart(2, "0")}:
                    {String(minutes % 60).padStart(2, "0")}
                  </th>

                  {days.map((d) => {
                    const slot = d.slots.find((s) => s.minutes === minutes);

                    if (!slot) {
                      return (
                        <td key={d.date} className={styles.cell}>
                          <span className={styles.closed}>—</span>
                        </td>
                      );
                    }

                    if (!slot.available) {
                      return (
                        <td key={d.date} className={styles.cell}>
                          <span className={styles.full} aria-label="満席">
                            ×
                          </span>
                        </td>
                      );
                    }

                    return (
                      <td key={d.date} className={styles.cell}>
                        <Link
                          href={`/confirm?menu=${menuId}&stylist=${stylistId}&date=${d.date}&time=${minutes}`}
                          className={styles.open}
                          aria-label={`${formatJstDate(d.date)} ${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")} を予約する`}
                        >
                          ○
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className={styles.note}>
        ○ を押すとお客様情報の入力に進みます。定休日は毎週火曜日・第3月曜日です。
        <br />
        ご予約は{BOOKABLE_DAYS}日先まで、開始1時間前まで承ります。
      </p>
    </div>
  );
}
