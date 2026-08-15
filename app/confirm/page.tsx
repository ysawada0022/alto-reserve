import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDayAvailability } from "@/lib/availability";
import { formatJstDate, minutesToLabel } from "@/lib/time";
import { Steps } from "@/components/Steps";
import { ConfirmForm } from "./ConfirmForm";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "お客様情報の入力" };

type Props = {
  searchParams: Promise<{
    menu?: string;
    stylist?: string;
    date?: string;
    time?: string;
  }>;
};

export default async function ConfirmPage({ searchParams }: Props) {
  const sp = await searchParams;
  const menuId = Number(sp.menu);
  const stylistId = Number(sp.stylist);
  const date = sp.date ?? "";
  const startMinutes = Number(sp.time);

  if (!menuId || !stylistId || !date || Number.isNaN(startMinutes)) notFound();

  const [menu, stylist] = await Promise.all([
    prisma.menu.findFirst({ where: { id: menuId, active: true } }),
    prisma.stylist.findFirst({ where: { id: stylistId, active: true } }),
  ]);

  if (!menu || !stylist) notFound();

  // この画面を開いた時点で埋まっていないか確かめる。
  // ただし最終的な判定は送信時に行う（ここから送信までの間にも埋まりうるため）。
  const slots = await getDayAvailability(stylistId, date, menu.minutes);
  const slot = slots.find((s) => s.minutes === startMinutes);
  const alreadyTaken = !slot || !slot.available;

  const endMinutes = startMinutes + menu.minutes;

  return (
    <div className="container">
      <Steps current={3} />

      <header className={styles.head}>
        <Link
          href={`/datetime?menu=${menuId}&stylist=${stylistId}&date=${date}`}
          className={styles.back}
        >
          &larr; 日時を選び直す
        </Link>
        <h1 className={styles.title}>ご予約内容の確認</h1>
      </header>

      <div className={styles.summary}>
        <dl className={styles.summaryList}>
          <div>
            <dt>メニュー</dt>
            <dd>
              {menu.name}
              <span className={styles.sub}>
                約{menu.minutes}分 / ¥{menu.price.toLocaleString()}
              </span>
            </dd>
          </div>
          <div>
            <dt>担当</dt>
            <dd>
              {stylist.name}
              <span className={styles.sub}>{stylist.role}</span>
            </dd>
          </div>
          <div>
            <dt>日時</dt>
            <dd>
              {formatJstDate(date)} {minutesToLabel(startMinutes)}
              <span className={styles.sub}>
                〜 {minutesToLabel(endMinutes)} 頃
              </span>
            </dd>
          </div>
        </dl>
      </div>

      {alreadyTaken ? (
        <div className={styles.taken} role="alert">
          <p className={styles.takenTitle}>
            申し訳ありません。この枠は埋まってしまいました。
          </p>
          <p className={styles.takenText}>
            別の日時をお選びください。
          </p>
          <Link
            href={`/datetime?menu=${menuId}&stylist=${stylistId}&date=${date}`}
            className="btn"
          >
            日時を選び直す
          </Link>
        </div>
      ) : (
        <ConfirmForm
          context={{ menuId, stylistId, date, startMinutes }}
        />
      )}
    </div>
  );
}
