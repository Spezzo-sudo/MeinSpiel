import { PrismaClient } from '@prisma/client';
import { env } from './config';

export const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: env.DATABASE_URL
    }
  }
});
