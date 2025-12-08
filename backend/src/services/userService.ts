import bcrypt from 'bcryptjs';
import { prisma } from '../db';

export type User = Awaited<ReturnType<typeof findById>>;

export async function findByEmail(email: string) {
  return prisma.user.findUnique({ where: { email: email.toLowerCase() } });
}

export async function findById(id: string) {
  return prisma.user.findUnique({ where: { id } });
}

export async function createUser(params: {
  email: string;
  password: string;
  displayName?: string;
}) {
  const normalizedEmail = params.email.toLowerCase();
  const existing = await findByEmail(normalizedEmail);
  if (existing) {
    throw new Error('EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(params.password, 10);
  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      displayName: params.displayName ?? normalizedEmail.split('@')[0]
    }
  });

  return user;
}

export async function verifyCredentials(email: string, password: string) {
  const user = await findByEmail(email);
  if (!user) return null;

  const matches = await bcrypt.compare(password, user.passwordHash);
  return matches ? user : null;
}

export async function updateProfile(
  userId: string,
  data: Partial<{ displayName: string; avatarUrl: string }>
) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data
  });

  return updated;
}

export function serializeUser(user: { passwordHash?: string | null } & Record<string, unknown>) {
  const { passwordHash: _passwordHash, ...publicFields } = user;
  return publicFields;
}
