import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import styles from "./layout.module.css";

const noto = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-noto",
});

/** ALTOのサイト本体。予約から戻れるようにリンクしておく */
const SITE_URL = "https://ysawada0022.github.io/alto-hair-salon/";

export const metadata: Metadata = {
  title: {
    default: "ご予約｜ALTO HAIR SALON",
    template: "%s｜ALTO 予約",
  },
  description:
    "ALTO（渋谷）のご予約ページです。メニューと担当スタイリスト、ご希望の日時をお選びください。",
  robots: { index: false }, // ポートフォリオ用のため検索には載せない
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className={noto.variable}>
      <body>
        <a className="u-visually-hidden" href="#main">
          本文へスキップ
        </a>

        <header className={styles.header}>
          <div className={`container ${styles.headerInner}`}>
            <a href={SITE_URL} className={styles.logo}>
              ALTO<span className={styles.dot}>.</span>
              <span className={styles.logoSub}>HAIR SALON SHIBUYA</span>
            </a>

            <nav aria-label="ナビゲーション">
              <ul className={styles.nav}>
                <li>
                  <Link href="/">ご予約</Link>
                </li>
                <li>
                  <Link href="/lookup">予約の確認</Link>
                </li>
                <li>
                  <a href={SITE_URL}>サイトへ戻る</a>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <main id="main" className={styles.main}>
          {children}
        </main>

        <footer className={styles.footer}>
          <div className="container">
            <p className={styles.note}>
              このページはポートフォリオ用に制作した架空のサロンの予約システムです。
              ご入力いただいた内容は管理画面に保存されますが、実際にご連絡することはありません。
            </p>
            <p className={styles.copy}>&copy; 2026 ALTO</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
