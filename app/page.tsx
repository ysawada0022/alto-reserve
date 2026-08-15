import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Steps } from "@/components/Steps";
import styles from "./page.module.css";

/** メニューは滅多に変わらないので、一定時間はキャッシュを使う */
export const revalidate = 600;

export const metadata = { title: "メニューを選ぶ" };

export default async function MenuSelectPage() {
  const menus = await prisma.menu.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
  });

  // カテゴリーごとにまとめる。11件を1列に並べると探しにくいため。
  const categories = menus.reduce<Record<string, typeof menus>>((acc, m) => {
    (acc[m.category] ??= []).push(m);
    return acc;
  }, {});

  return (
    <div className="container">
      <Steps current={0} />

      <header className={styles.head}>
        <h1 className={styles.title}>ご希望のメニューをお選びください</h1>
        <p className={styles.lead}>
          料金は税込です。当日、仕上がりのご相談のうえで変更することもできます。
        </p>
      </header>

      {Object.entries(categories).map(([category, items]) => (
        <section key={category} className={styles.group}>
          <h2 className={styles.groupTitle}>{category}</h2>

          <ul className={styles.list}>
            {items.map((menu) => (
              <li key={menu.id}>
                <Link href={`/stylist?menu=${menu.id}`} className={styles.item}>
                  <span className={styles.itemName}>{menu.name}</span>
                  <span className={styles.itemMeta}>
                    <span className={styles.time}>約{menu.minutes}分</span>
                    <span className={styles.price}>
                      ¥{menu.price.toLocaleString()}
                    </span>
                  </span>
                  <span className={styles.arrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className={styles.lookup}>
        すでにご予約済みの方は
        <Link href="/lookup">予約の確認</Link>
        からご覧いただけます。
      </p>
    </div>
  );
}
