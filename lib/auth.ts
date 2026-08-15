import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { verifyPassword } from "./password";

/**
 * スタッフのログイン
 *
 * Cookieにはセッショントークンだけを入れる。
 * 役割や有効期限をCookie側に持たせると、盗まれたときに
 * サーバーからは無効にできない。判定は毎回DBを見る。
 */

const COOKIE_NAME = "alto_session";
const SESSION_DAYS = 7;

export type SessionUser = {
  id: number;
  name: string;
  email: string;
};

export async function login(
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await prisma.staffUser.findUnique({ where: { email } });

  // 利用者が存在しない場合でもハッシュ検証と同等の時間をかける。
  // 「応答が速い＝そのメールアドレスは未登録」と分かってしまうため。
  const hash = user?.passwordHash ?? "scrypt$00$00";
  const valid = await verifyPassword(password, hash);

  if (!user || !valid) {
    return { ok: false, message: "メールアドレスまたはパスワードが違います。" };
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({ data: { token, userId: user.id, expiresAt } });

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true, // JavaScriptから読めなくする
    sameSite: "lax", // 他サイトからの送信を防ぐ
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { ok: true };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (token) {
    // サーバー側の記録も消す。Cookieを削るだけだと、
    // 控えられていたトークンで再びアクセスできてしまう。
    await prisma.session.deleteMany({ where: { token } });
  }

  store.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) return null;

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };
}

/** 期限切れのセッションを掃除する */
export async function purgeExpiredSessions(): Promise<number> {
  const { count } = await prisma.session.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return count;
}
