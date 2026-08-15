import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * パスワードのハッシュ化
 *
 * Node標準のscryptを使う。bcryptなどの外部パッケージはネイティブ拡張を含み、
 * デプロイ先でのビルドが必要になることがあるため、依存を増やさない選択にした。
 *
 * scryptは計算に時間とメモリを要するため、ハッシュが漏れても
 * 総当たりに現実的でない時間がかかる。
 */

const scrypt = promisify(scryptCb);

/** 出力の形式：scrypt$<ソルト16進>$<ハッシュ16進> */
const PREFIX = "scrypt";
const KEY_LENGTH = 32;

export async function hashPassword(password: string): Promise<string> {
  // ソルトは利用者ごとに変える。同じパスワードでも別のハッシュになり、
  // 事前計算した対応表（レインボーテーブル）が使えなくなる。
  const salt = randomBytes(16);
  const key = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;

  return `${PREFIX}$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [prefix, saltHex, keyHex] = stored.split("$");

  if (prefix !== PREFIX || !saltHex || !keyHex) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(keyHex, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;

  // 先頭から1バイトずつ比較すると、一致した長さが処理時間に出て
  // 正解の推測に使えてしまう。長さに依存しない比較を使う。
  return timingSafeEqual(actual, expected);
}
