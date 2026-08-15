import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 の設定
 *
 * 接続URLはschema.prismaに書けなくなり、ここで渡す形になった。
 * マイグレーション実行時にだけ使われる。
 * アプリ側の接続は lib/prisma.ts でアダプタを組み立てている。
 */
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
