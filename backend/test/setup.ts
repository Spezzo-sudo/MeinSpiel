import { execSync } from 'node:child_process';
import { afterAll, beforeAll } from 'vitest';
import { prisma } from '../src/db';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./test.db';
}

beforeAll(async () => {
  execSync('npx prisma migrate deploy --schema prisma/schema.prisma', { stdio: 'inherit' });
  await prisma.lobbyMember.deleteMany();
  await prisma.lobby.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
