import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const username = (process.env.SEED_USERNAME ?? "admin").trim().toLowerCase();
  const name = process.env.SEED_NAME ?? "Pemilik";
  const password = process.env.SEED_PASSWORD;

  if (!password || password.length < 8) {
    throw new Error("SEED_PASSWORD wajib diisi di .env dan minimal 8 karakter.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // upsert: menjalankan seed lagi akan mereset password akun ini.
  await prisma.user.upsert({
    where: { username },
    update: { name, passwordHash },
    create: { name, username, passwordHash },
  });

  console.log(`Akun siap dipakai. Username: ${username}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
