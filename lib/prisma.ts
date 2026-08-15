import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "./generated/prisma/client";

/**
 * Prismaクライアント
 *
 * 開発中はホットリロードのたびにモジュールが読み直されるため、
 * 毎回新しいクライアントを作ると接続が増え続けて上限に達する。
 * グローバルに1つだけ持たせて使い回す。
 *
 * 接続数はJawsDBの無料枠（10）を超えないよう絞っている。
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL が設定されていません");
  }

  // アダプタは接続文字列ではなく個別の設定を受け取るため、URLを分解する
  const parsed = new URL(url);

  const adapter = new PrismaMariaDb({
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ""),
    // JawsDBの無料枠は同時接続10までなので、それを超えないよう絞る
    connectionLimit: 5,
  });

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
