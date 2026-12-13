import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client.ts";
import { rentals } from "../lib/catalog/data.ts";
import { categoryLabels } from "../lib/catalog/types.ts";

config({ quiet: true });

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  const exampleEmail = "katalog@sewa-in.invalid";
  const ownerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  const owner = ownerEmail
    ? await prisma.user.findUnique({ where: { email: ownerEmail }, select: { id: true } })
    : await prisma.user.upsert({ where: { email: exampleEmail }, update: {}, create: { name: "Katalog Sewa-in", email: exampleEmail, passwordHash: "disabled" } });
  if (!owner) throw new Error("Daftarkan akun SEED_OWNER_EMAIL sebelum menjalankan seed.");

  for (const { category, gallery, reviews, ...item } of rentals) {
    const categoryId = Object.keys(categoryLabels).find((key) => categoryLabels[key] === category);
    await prisma.rentalItem.upsert({
      where: { id: item.id }, update: {},
      create: {
        ...item, ownerId: owner.id, category: categoryId,
        gallery: { create: (gallery ?? []).map((photo, position) => ({ ...photo, position })) },
        reviews: { create: (reviews ?? []).map(({ id, rating, comment }) => ({ id, rating, comment, authorId: owner.id })) },
      },
    });
  }
  if (ownerEmail) await prisma.rentalItem.updateMany({ where: { id: { in: rentals.map(({ id }) => id) }, owner: { email: exampleEmail } }, data: { ownerId: owner.id } });
  console.log(`Seed selesai untuk ${rentals.length} barang katalog.`);
} finally {
  await prisma.$disconnect();
}
