import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client.ts";
import { rentalCarDemo, rentals } from "../lib/catalog/data.ts";
import { categoryLabels } from "../lib/catalog/types.ts";

config({ quiet: true });

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function seedItems(tx, items, ownerId, storeId) {
  for (const { category, gallery, reviews, ...item } of items) {
    const categoryId = Object.keys(categoryLabels).find((key) => categoryLabels[key] === category);
    await tx.rentalItem.upsert({
      where: { id: item.id }, update: {},
      create: {
        ...item, ownerId, storeId, category: categoryId,
        units: { create: { number: 1 } },
        gallery: { create: (gallery ?? []).map((photo, position) => ({ ...photo, position })) },
        reviews: { create: (reviews ?? []).map(({ id, rating, comment }) => ({ id, rating, comment, authorId: ownerId })) },
      },
    });
  }
}

try {
  const exampleEmail = "katalog@sewa-in.invalid";
  const ownerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  await prisma.$transaction(async (tx) => {
    const owner = ownerEmail
      ? await tx.user.findUnique({ where: { email: ownerEmail }, select: { id: true, name: true } })
      : await tx.user.upsert({ where: { email: exampleEmail }, update: {}, create: { name: "Katalog Sewa-in", email: exampleEmail, passwordHash: "disabled" } });
    if (!owner) throw new Error("Daftarkan akun SEED_OWNER_EMAIL sebelum menjalankan seed.");
    const store = await tx.rentalStore.upsert({
      where: { ownerId: owner.id },
      update: {},
      create: { ownerId: owner.id, name: ownerEmail ? `Toko ${owner.name}` : owner.name },
      select: { id: true },
    });

    await seedItems(tx, rentals, owner.id, store.id);
    if (ownerEmail) await tx.rentalItem.updateMany({
      where: { id: { in: rentals.map(({ id }) => id) }, owner: { email: exampleEmail } },
      data: { ownerId: owner.id, storeId: store.id },
    });

    const demoEmail = "rental-mobil-demo@sewa-in.invalid";
    const demoOwner = await tx.user.upsert({
      where: { email: demoEmail },
      update: {},
      create: { name: rentalCarDemo.profile.name, email: demoEmail, passwordHash: "disabled" },
      select: { id: true, passwordHash: true },
    });
    if (demoOwner.passwordHash !== "disabled") throw new Error("Email toko demo sudah digunakan akun lain.");
    const demoStore = await tx.rentalStore.upsert({
      where: { ownerId: demoOwner.id },
      update: {},
      create: { ownerId: demoOwner.id, ...rentalCarDemo.profile },
      select: { id: true },
    });
    await seedItems(tx, rentalCarDemo.items, demoOwner.id, demoStore.id);
  }, { timeout: 30_000 });
  console.log(`Seed selesai untuk ${rentals.length} barang katalog dan ${rentalCarDemo.items.length} mobil demo.`);
} finally {
  await prisma.$disconnect();
}
