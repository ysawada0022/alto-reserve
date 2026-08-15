import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Steps } from "@/components/Steps";
import styles from "./page.module.css";

export const metadata = { title: "スタイリストを選ぶ" };

type Props = { searchParams: Promise<{ menu?: string }> };

export default async function StylistSelectPage({ searchParams }: Props) {
  const { menu: menuParam } = await searchParams;
  const menuId = Number(menuParam);

  // 選択はすべてURLに乗せている。直接この画面を開かれた場合や、
  // ブラウザバックで戻ってきた場合でも状態が壊れない。
  if (!menuId) notFound();

  const [menu, stylists] = await Promise.all([
    prisma.menu.findFirst({ where: { id: menuId, active: true } }),
    prisma.stylist.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  if (!menu) notFound();

  return (
    <div className="container">
      <Steps current={1} />

      <header className={styles.head}>
        <Link href="/" className={styles.back}>
          &larr; メニューを選び直す
        </Link>
        <h1 className={styles.title}>担当スタイリストをお選びください</h1>
        <p className={styles.selected}>
          <span className={styles.selectedLabel}>選択中</span>
          {menu.name}（約{menu.minutes}分 / ¥{menu.price.toLocaleString()}）
        </p>
      </header>

      <ul className={styles.list}>
        {stylists.map((s) => (
          <li key={s.id}>
            <Link
              href={`/datetime?menu=${menu.id}&stylist=${s.id}`}
              className={styles.item}
            >
              <span className={styles.avatar} aria-hidden="true">
                {s.name.slice(0, 1)}
              </span>
              <span className={styles.body}>
                <span className={styles.name}>{s.name}</span>
                <span className={styles.nameEn}>{s.nameEn}</span>
                <span className={styles.role}>{s.role}</span>
              </span>
              <span className={styles.arrow} aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
