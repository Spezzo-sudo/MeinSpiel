import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import { prisma } from '../db';

export type LobbyStatus = 'open' | 'started';
export type LobbyRole = 'host' | 'member';

export type Lobby = Awaited<ReturnType<typeof findLobby>>;

function normalizeLobbyStatus(status: string): LobbyStatus {
  return status === 'started' ? 'started' : 'open';
}

function normalizeRole(role: string): LobbyRole {
  return role === 'host' ? 'host' : 'member';
}

function mapLobby<T extends { status: string; members: Array<{ role: string }> }>(lobby: T) {
  return {
    ...lobby,
    status: normalizeLobbyStatus(lobby.status),
    members: lobby.members.map((member) => ({
      ...member,
      role: normalizeRole(member.role)
    }))
  };
}

export async function createLobby(params: { name: string; hostId: string; maxPlayers: number }, tx?: PrismaClient) {
  const client = tx ?? prisma;
  const host = await client.user.findUnique({ where: { id: params.hostId } });
  if (!host) throw new Error('HOST_NOT_FOUND');

  const lobby = await client.lobby.create({
    data: {
      name: params.name,
      maxPlayers: params.maxPlayers,
      hostId: params.hostId,
      members: {
        create: {
          userId: params.hostId,
          role: 'host'
        }
      }
    },
    include: {
      members: true
    }
  });

  return mapLobby(lobby);
}

export async function listOpenLobbies() {
  const lobbies = await prisma.lobby.findMany({
    where: { status: 'open' },
    include: { members: true },
    orderBy: { createdAt: 'desc' }
  });
  return lobbies.map(mapLobby);
}

export async function findLobby(id: string) {
  const lobby = await prisma.lobby.findUnique({ where: { id }, include: { members: true } });
  return lobby ? mapLobby(lobby) : undefined;
}

export async function joinLobby(lobbyId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const lobby = await tx.lobby.findUnique({ where: { id: lobbyId }, include: { members: true } });
    if (!lobby) return 'NOT_FOUND' as const;
    if (lobby.status !== 'open') return 'ALREADY_STARTED' as const;

    const alreadyMember = lobby.members.some((m) => m.userId === userId);
    if (alreadyMember) return mapLobby(lobby);
    if (lobby.members.length >= lobby.maxPlayers) return 'FULL' as const;

    await tx.lobbyMember.create({
      data: {
        lobbyId,
        userId,
        role: 'member'
      }
    });

    const updated = await tx.lobby.findUniqueOrThrow({ where: { id: lobbyId }, include: { members: true } });
    return mapLobby(updated);
  });
}

export async function leaveLobby(lobbyId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const lobby = await tx.lobby.findUnique({ where: { id: lobbyId }, include: { members: true } });
    if (!lobby) return 'NOT_FOUND' as const;

    const member = lobby.members.find((m) => m.userId === userId);
    if (!member) return 'NOT_MEMBER' as const;

    await tx.lobbyMember.delete({ where: { id: member.id } });

    const remainingMembers = await tx.lobbyMember.findMany({
      where: { lobbyId },
      orderBy: { joinedAt: 'asc' }
    });

    if (remainingMembers.length === 0) {
      await tx.lobby.delete({ where: { id: lobbyId } });
      return 'NOT_FOUND' as const;
    }

    if (lobby.hostId === userId) {
      const newHost = remainingMembers[0];
      await tx.lobby.update({
        where: { id: lobbyId },
        data: {
          hostId: newHost.userId
        }
      });
      await tx.lobbyMember.update({ where: { id: newHost.id }, data: { role: 'host' } });
    }

    const refreshed = await tx.lobby.findUniqueOrThrow({ where: { id: lobbyId }, include: { members: true } });
    return mapLobby(refreshed);
  });
}

export async function startLobby(lobbyId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const lobby = await tx.lobby.findUnique({ where: { id: lobbyId }, include: { members: true } });
    if (!lobby) return 'NOT_FOUND' as const;
    if (lobby.hostId !== userId) return 'NOT_HOST' as const;
    if (lobby.status !== 'open') return 'ALREADY_STARTED' as const;

    const updated = await tx.lobby.update({
      where: { id: lobbyId },
      data: {
        status: 'started',
        mapSeed: randomUUID(),
        startedAt: new Date()
      },
      include: { members: true }
    });

    return mapLobby(updated);
  });
}

export function serializeLobby(lobby: Lobby) {
  return lobby;
}
