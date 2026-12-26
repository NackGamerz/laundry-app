// Dijalankan di VPS setelah pemasangan dan pemulihan data. Password bawaan tertulis di kode yang bisa
// dibaca orang lain, jadi akun yang masih memakainya diberi password acak yang ditampilkan sekali.
import { randomInt } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEFAULTS = ["admin123", "owner123", "kasir123"];
const CHARS = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa huruf yang mirip angka

async function main() {
  const changed: string[] = [];
  for (const user of await prisma.user.findMany({ orderBy: { id: "asc" } })) {
    const isDefault = DEFAULTS.some((p) => bcrypt.compareSync(p, user.passwordHash));
    if (!isDefault) continue;
    const password = Array.from({ length: 12 }, () => CHARS[randomInt(CHARS.length)]).join("");
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(password, 10), failedLogins: 0, lockedUntil: null },
    });
    changed.push(`  ${user.username.padEnd(12)} ${password}`);
  }
  if (changed.length) {
    console.log("\nPASSWORD BARU (catat sekarang, hanya ditampilkan sekali):");
    console.log(changed.join("\n") + "\n");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
