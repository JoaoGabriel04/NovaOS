/**
 * Seeds machine-level defaults: built-in wallpapers and OOBE flag.
 * User data is created by the OOBE flow itself, never seeded.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.systemState.upsert({
    where: { key: 'oobe.completed' },
    update: {},
    create: { key: 'oobe.completed', value: 'false' },
  });
  console.log('[seed] system state ready');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
