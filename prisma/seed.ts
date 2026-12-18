// Data awal: akun default, pengaturan outlet, daftar akun akuntansi, dan contoh layanan.
// Harga layanan di sini hanya contoh; ubah lewat menu Admin > Layanan.
import { PrismaClient, AccountType, ServiceUnit, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const accounts: { code: string; name: string; type: AccountType }[] = [
  { code: "1-100", name: "Kas", type: "ASET" },
  { code: "1-110", name: "Bank", type: "ASET" },
  { code: "1-200", name: "Piutang usaha", type: "ASET" },
  { code: "1-300", name: "Persediaan bahan", type: "ASET" },
  { code: "1-500", name: "Peralatan", type: "ASET" },
  { code: "2-100", name: "Utang usaha", type: "KEWAJIBAN" },
  { code: "3-100", name: "Modal pemilik", type: "MODAL" },
  { code: "3-200", name: "Prive", type: "MODAL" },
  { code: "3-300", name: "Laba ditahan", type: "MODAL" },
  { code: "4-100", name: "Pendapatan jasa laundry", type: "PENDAPATAN" },
  { code: "5-100", name: "Beban deterjen dan parfum", type: "BEBAN" },
  { code: "5-110", name: "Beban plastik dan kemasan", type: "BEBAN" },
  { code: "5-200", name: "Beban listrik", type: "BEBAN" },
  { code: "5-210", name: "Beban air", type: "BEBAN" },
  { code: "5-220", name: "Beban gas", type: "BEBAN" },
  { code: "5-300", name: "Beban gaji", type: "BEBAN" },
  { code: "5-400", name: "Beban sewa", type: "BEBAN" },
  { code: "5-500", name: "Beban perawatan mesin", type: "BEBAN" },
  { code: "5-600", name: "Beban selisih kas", type: "BEBAN" },
  { code: "5-900", name: "Beban lain-lain", type: "BEBAN" },
];

const services: { name: string; unit: ServiceUnit; price: number; durationHours: number }[] = [
  { name: "Cuci setrika (contoh)", unit: "KG", price: 7000, durationHours: 48 },
  { name: "Cuci kering lipat (contoh)", unit: "KG", price: 5000, durationHours: 48 },
  { name: "Setrika saja (contoh)", unit: "KG", price: 4000, durationHours: 24 },
  { name: "Ekspres cuci setrika (contoh)", unit: "KG", price: 12000, durationHours: 6 },
  { name: "Bed cover (contoh)", unit: "PCS", price: 25000, durationHours: 72 },
];

const users: { name: string; username: string; roles: Role[]; password: string }[] = [
  { name: "Admin", username: "admin", roles: ["ADMIN"], password: process.env.SEED_ADMIN_PASSWORD ?? "admin123" },
  { name: "Owner", username: "owner", roles: ["OWNER"], password: process.env.SEED_OWNER_PASSWORD ?? "owner123" },
  { name: "Kasir 1", username: "kasir1", roles: ["KASIR"], password: process.env.SEED_KASIR_PASSWORD ?? "kasir123" },
];

async function main() {
  for (const a of accounts) {
    await prisma.account.upsert({ where: { code: a.code }, update: { name: a.name, type: a.type }, create: a });
  }

  await prisma.outletSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, name: "FreshPol", address: "", phone: "", receiptFooter: "Laundry Andalan Kamu. Terima kasih!" },
  });

  if ((await prisma.service.count()) === 0) {
    await prisma.service.createMany({ data: services });
  }

  for (const u of users) {
    const exists = await prisma.user.findUnique({ where: { username: u.username } });
    if (!exists) {
      await prisma.user.create({
        data: { name: u.name, username: u.username, roles: u.roles, passwordHash: await bcrypt.hash(u.password, 10) },
      });
    }
  }
  console.log("Seed selesai. Segera ganti password default setelah login pertama.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
