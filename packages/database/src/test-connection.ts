import { prisma } from './index.js';

async function main() {
  try {
    const result = await prisma.$queryRaw<
      { server_time: Date; database: string }[]
    >`
      SELECT NOW() AS server_time,
             current_database() AS database
    `;

    console.log('PRISMA CONNECTED TO NEON!');
    console.log(result[0]);
  } catch (error) {
    console.error('PRISMA CONNECTION FAILED:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

await main();