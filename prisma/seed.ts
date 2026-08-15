// スクリプトから直接動かすため、.env を読み込む（Next.js経由なら自動で読まれる）
import "dotenv/config";

import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/password";

/**
 * 初期データ
 *
 * スタイリストとメニューは ALTO のサイト（stylist.html / menu.html）に
 * 合わせている。予約アプリ側だけ内容が違うと、見た人が混乱するため。
 *
 * 何度実行しても同じ状態になるよう、キーを決めて upsert している。
 */

const stylists = [
  { name: "綾瀬 悠", nameEn: "Yu Ayase", role: "オーナースタイリスト", sortOrder: 1 },
  { name: "藤原 咲希", nameEn: "Saki Fujiwara", role: "スタイリスト", sortOrder: 2 },
  { name: "桐山 廉", nameEn: "Ren Kiriyama", role: "スタイリスト", sortOrder: 3 },
];

const menus = [
  { name: "カット", minutes: 60, price: 6600, category: "カット", sortOrder: 1 },
  { name: "前髪カット", minutes: 15, price: 1100, category: "カット", sortOrder: 2 },
  { name: "キッズカット（小学生以下）", minutes: 30, price: 3300, category: "カット", sortOrder: 3 },
  { name: "イルミナカラー", minutes: 90, price: 8800, category: "カラー", sortOrder: 4 },
  { name: "リタッチカラー（根元3cmまで）", minutes: 70, price: 6600, category: "カラー", sortOrder: 5 },
  { name: "ハイライト / バレイヤージュ", minutes: 150, price: 16500, category: "カラー", sortOrder: 6 },
  { name: "クリープパーマ", minutes: 120, price: 12100, category: "パーマ", sortOrder: 7 },
  { name: "前髪・部分ストレート", minutes: 60, price: 6600, category: "パーマ", sortOrder: 8 },
  { name: "炭酸ヘッドスパ", minutes: 20, price: 4400, category: "スパ・トリートメント", sortOrder: 9 },
  { name: "髪質改善トリートメント", minutes: 45, price: 8800, category: "スパ・トリートメント", sortOrder: 10 },
  { name: "クイックトリートメント", minutes: 10, price: 2200, category: "スパ・トリートメント", sortOrder: 11 },
];

async function main() {
  console.log("=== スタイリスト ===");
  for (const s of stylists) {
    const existing = await prisma.stylist.findFirst({ where: { nameEn: s.nameEn } });
    const row = existing
      ? await prisma.stylist.update({ where: { id: existing.id }, data: s })
      : await prisma.stylist.create({ data: s });
    console.log(`  #${row.id} ${row.name}（${row.role}）`);
  }

  console.log("=== メニュー ===");
  for (const m of menus) {
    const existing = await prisma.menu.findFirst({ where: { name: m.name } });
    const row = existing
      ? await prisma.menu.update({ where: { id: existing.id }, data: m })
      : await prisma.menu.create({ data: m });
    console.log(`  #${row.id} ${row.name}（${row.minutes}分 / ¥${row.price.toLocaleString()}）`);
  }

  console.log("=== スタッフ ===");
  const email = "staff@alto.example";
  // 初期パスワードは環境変数で渡す。コードに書くと公開リポジトリに残るため。
  const password = process.env.SEED_STAFF_PASSWORD;
  if (!password) {
    console.log("  SEED_STAFF_PASSWORD が未設定のため、スタッフは作成しません");
  } else {
    const passwordHash = await hashPassword(password);
    const staff = await prisma.staffUser.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, name: "受付スタッフ", passwordHash },
    });
    console.log(`  #${staff.id} ${staff.email}`);
  }
}

main()
  .then(() => console.log("\n完了"))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
