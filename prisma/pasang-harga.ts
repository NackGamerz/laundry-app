// Pasang daftar harga FreshPol ke database yang sudah berisi data:
// layanan "(contoh)" dinonaktifkan, layanan FreshPol ditambah atau diperbarui berdasarkan nama.
// Jalankan: npm run harga:freshpol
import { PrismaClient } from "@prisma/client";
import { FRESHPOL_SERVICES } from "./harga-freshpol";

const prisma = new PrismaClient();

async function main() {
  const off = await prisma.service.updateMany({ where: { name: { endsWith: "(contoh)" } }, data: { active: false } });
  for (const s of FRESHPOL_SERVICES) {
    const existing = await prisma.service.findFirst({ where: { name: s.name } });
    if (existing) await prisma.service.update({ where: { id: existing.id }, data: { ...s, active: true } });
    else await prisma.service.create({ data: s });
  }
  console.log(`${off.count} layanan contoh dinonaktifkan, ${FRESHPOL_SERVICES.length} layanan FreshPol terpasang.`);
}

main().finally(() => prisma.$disconnect());
