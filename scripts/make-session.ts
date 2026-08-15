import "dotenv/config";
import { randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma";

/** スクリーンショット撮影用に、一時的なログインセッションを作る */
async function main() {
  const user = await prisma.staffUser.findFirstOrThrow();
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: { token, userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) },
  });
  console.log(token);
}
main().catch(console.error).finally(() => prisma.$disconnect());
