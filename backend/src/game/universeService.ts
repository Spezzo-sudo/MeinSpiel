/**
 * Universe Service
 *
 * Manages universe creation, listing, and player joining.
 */

import { prisma } from '../db';
import {
  UNIVERSE_SPEEDS,
  UNIVERSE_SPEED_CONFIG,
  MAP_CONFIG,
  ISLAND_TYPES,
  determineIslandType,
  STARTING_RESOURCES,
  RESOURCES,
  type UniverseSpeed,
} from './gameConfig';

// =============================================================================
// TYPES
// =============================================================================

export interface UniverseCreateInput {
  name: string;
  description?: string;
  speed?: UniverseSpeed;
  settings?: Record<string, unknown>;
}

export interface UniverseJoinResult {
  player: {
    id: string;
    universeId: string;
    cloudOre: number;
    aetherSteam: number;
    copperCog: number;
    skyWood: number;
    points: number;
  };
  island: {
    id: string;
    sector: number;
    position: number;
    type: string;
  };
}

// =============================================================================
// SERVICE FUNCTIONS
// =============================================================================

/**
 * Create a new universe
 */
export async function createUniverse(input: UniverseCreateInput) {
  const { name, description, speed = UNIVERSE_SPEEDS.NORMAL, settings = {} } = input;

  // Validate speed
  if (!Object.values(UNIVERSE_SPEEDS).includes(speed)) {
    return { error: 'INVALID_SPEED' as const };
  }

  // Check if name is already taken
  const existing = await prisma.universe.findUnique({ where: { name } });
  if (existing) {
    return { error: 'NAME_TAKEN' as const };
  }

  // Create universe
  const universe = await prisma.universe.create({
    data: {
      name,
      description,
      speed,
      settings: JSON.stringify(settings),
    },
  });

  // Pre-generate some islands for the universe
  await generateInitialIslands(universe.id);

  return { universe };
}

/**
 * List all active universes
 */
export async function listUniverses() {
  const universes = await prisma.universe.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { players: true },
      },
    },
  });

  return universes.map((u) => ({
    id: u.id,
    name: u.name,
    description: u.description,
    speed: u.speed,
    speedInfo: UNIVERSE_SPEED_CONFIG[u.speed as UniverseSpeed],
    playerCount: u._count.players,
    createdAt: u.createdAt,
  }));
}

/**
 * Get universe details
 */
export async function getUniverse(universeId: string) {
  const universe = await prisma.universe.findUnique({
    where: { id: universeId },
    include: {
      _count: {
        select: { players: true, islands: true },
      },
    },
  });

  if (!universe) {
    return { error: 'NOT_FOUND' as const };
  }

  return {
    universe: {
      ...universe,
      settings: JSON.parse(universe.settings),
      speedInfo: UNIVERSE_SPEED_CONFIG[universe.speed as UniverseSpeed],
      playerCount: universe._count.players,
      islandCount: universe._count.islands,
    },
  };
}

/**
 * Join a universe (creates player and assigns starting island)
 */
export async function joinUniverse(
  userId: string,
  universeId: string
): Promise<{ error: string } | { result: UniverseJoinResult }> {
  // Check if universe exists and is active
  const universe = await prisma.universe.findUnique({
    where: { id: universeId },
  });

  if (!universe) {
    return { error: 'UNIVERSE_NOT_FOUND' };
  }

  if (!universe.isActive) {
    return { error: 'UNIVERSE_INACTIVE' };
  }

  // Check if user already has a player in this universe
  const existingPlayer = await prisma.player.findUnique({
    where: {
      userId_universeId: { userId, universeId },
    },
  });

  if (existingPlayer) {
    return { error: 'ALREADY_JOINED' };
  }

  // Find an uncolonized island for the new player
  const availableIsland = await findAvailableIsland(universeId);

  if (!availableIsland) {
    // Generate more islands if needed
    await generateMoreIslands(universeId);
    const newIsland = await findAvailableIsland(universeId);
    if (!newIsland) {
      return { error: 'NO_AVAILABLE_ISLANDS' };
    }
  }

  const island = availableIsland || (await findAvailableIsland(universeId));

  if (!island) {
    return { error: 'NO_AVAILABLE_ISLANDS' };
  }

  // Create player and assign island in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create the player
    const player = await tx.player.create({
      data: {
        userId,
        universeId,
        cloudOre: STARTING_RESOURCES[RESOURCES.CLOUD_ORE],
        aetherSteam: STARTING_RESOURCES[RESOURCES.AETHER_STEAM],
        copperCog: STARTING_RESOURCES[RESOURCES.COPPER_COG],
        skyWood: STARTING_RESOURCES[RESOURCES.SKY_WOOD],
      },
    });

    // Assign the island to the player
    const updatedIsland = await tx.island.update({
      where: { id: island.id },
      data: {
        playerId: player.id,
        colonizedAt: new Date(),
        name: `Heimatinsel`,
      },
    });

    // Create starting buildings (Command Center level 1)
    await tx.building.create({
      data: {
        playerId: player.id,
        islandId: updatedIsland.id,
        type: 'command_center',
        level: 1,
      },
    });

    return { player, island: updatedIsland };
  });

  return {
    result: {
      player: {
        id: result.player.id,
        universeId: result.player.universeId,
        cloudOre: result.player.cloudOre,
        aetherSteam: result.player.aetherSteam,
        copperCog: result.player.copperCog,
        skyWood: result.player.skyWood,
        points: result.player.points,
      },
      island: {
        id: result.island.id,
        sector: result.island.sector,
        position: result.island.position,
        type: result.island.type,
      },
    },
  };
}

/**
 * Leave a universe (deactivates player, keeps data for history)
 */
export async function leaveUniverse(userId: string, universeId: string) {
  const player = await prisma.player.findUnique({
    where: {
      userId_universeId: { userId, universeId },
    },
  });

  if (!player) {
    return { error: 'NOT_IN_UNIVERSE' as const };
  }

  // Deactivate player instead of deleting (preserves game history)
  await prisma.player.update({
    where: { id: player.id },
    data: { isActive: false },
  });

  // Release all islands back to uncolonized
  await prisma.island.updateMany({
    where: { playerId: player.id },
    data: { playerId: null, colonizedAt: null },
  });

  return { success: true };
}

/**
 * Get player's data in a universe
 */
export async function getPlayerInUniverse(userId: string, universeId: string) {
  const player = await prisma.player.findUnique({
    where: {
      userId_universeId: { userId, universeId },
    },
    include: {
      islands: {
        include: {
          buildings: true,
        },
      },
      user: {
        select: {
          displayName: true,
          avatarUrl: true,
        },
      },
    },
  });

  if (!player) {
    return { error: 'NOT_FOUND' as const };
  }

  return { player };
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Generate initial islands for a new universe
 */
async function generateInitialIslands(universeId: string) {
  const islands = [];

  // Generate islands for the first few sectors
  for (let sector = 1; sector <= 3; sector++) {
    for (let position = 1; position <= 50; position++) {
      const seed = sector * 1000 + position;
      const type = determineIslandType(seed);

      islands.push({
        universeId,
        sector,
        position,
        type,
      });
    }
  }

  await prisma.island.createMany({ data: islands });
}

/**
 * Generate more islands when needed
 */
async function generateMoreIslands(universeId: string) {
  // Find the highest sector with islands
  const lastIsland = await prisma.island.findFirst({
    where: { universeId },
    orderBy: [{ sector: 'desc' }, { position: 'desc' }],
  });

  const startSector = lastIsland ? lastIsland.sector : 1;
  const startPosition = lastIsland ? lastIsland.position + 1 : 1;

  const islands = [];
  let sector = startSector;
  let position = startPosition;

  // Generate 50 more islands
  for (let i = 0; i < 50; i++) {
    if (position > MAP_CONFIG.islandsPerSector) {
      sector++;
      position = 1;
    }

    const seed = sector * 1000 + position;
    const type = determineIslandType(seed);

    islands.push({
      universeId,
      sector,
      position,
      type,
    });

    position++;
  }

  await prisma.island.createMany({
    data: islands,
  });
}

/**
 * Find an available (uncolonized) island
 */
async function findAvailableIsland(universeId: string) {
  return prisma.island.findFirst({
    where: {
      universeId,
      playerId: null,
    },
    orderBy: [{ sector: 'asc' }, { position: 'asc' }],
  });
}

/**
 * Serialize universe for API response
 */
export function serializeUniverse(universe: {
  id: string;
  name: string;
  description: string | null;
  speed: string;
  isActive: boolean;
  createdAt: Date;
  settings: string;
}) {
  return {
    id: universe.id,
    name: universe.name,
    description: universe.description,
    speed: universe.speed,
    speedInfo: UNIVERSE_SPEED_CONFIG[universe.speed as UniverseSpeed],
    isActive: universe.isActive,
    createdAt: universe.createdAt,
    settings: JSON.parse(universe.settings),
  };
}
