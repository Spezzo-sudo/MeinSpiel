/**
 * Building Service
 *
 * Handles building construction, upgrades, and build queue management.
 */

import { prisma } from '../db';
import {
  BUILDINGS,
  BUILDING_CONFIG,
  UNIVERSE_SPEED_CONFIG,
  calculateBuildingCost,
  calculateBuildingTime,
  type BuildingType,
  type BuildingCost,
  type UniverseSpeed,
} from './gameConfig';
import { deductResources, syncResources, hasEnoughResources } from './resourceService';

// =============================================================================
// TYPES
// =============================================================================

export interface BuildingInfo {
  type: BuildingType;
  name: string;
  description: string;
  category: string;
  currentLevel: number;
  maxLevel: number;
  upgradeCost: BuildingCost | null;
  upgradeTime: number | null; // seconds
  canUpgrade: boolean;
  isBuilding: boolean;
  completesAt: Date | null;
  requirements: {
    met: boolean;
    details: string[];
  };
}

export interface BuildQueueItem {
  id: string;
  buildingType: string;
  targetLevel: number;
  startedAt: Date;
  completesAt: Date;
  remainingSeconds: number;
}

// =============================================================================
// SERVICE FUNCTIONS
// =============================================================================

/**
 * Get all buildings for an island with upgrade info
 */
export async function getIslandBuildings(
  playerId: string,
  islandId: string
): Promise<{ buildings: BuildingInfo[] } | { error: string }> {
  // Verify ownership
  const island = await prisma.island.findUnique({
    where: { id: islandId },
    include: {
      buildings: true,
      player: {
        include: {
          universe: { select: { speed: true } },
          islands: {
            include: { buildings: true },
          },
          buildQueue: {
            where: {
              status: 'building',
              islandId,
            },
          },
        },
      },
    },
  });

  if (!island) {
    return { error: 'ISLAND_NOT_FOUND' };
  }

  if (island.playerId !== playerId) {
    return { error: 'NOT_OWNER' };
  }

  const player = island.player!;
  const universeSpeed = player.universe.speed as UniverseSpeed;

  // Get current resources for cost checking
  const resources = await syncResources(playerId);
  if ('error' in resources) {
    return { error: resources.error };
  }

  // Find workshop level for build time calculations
  const workshopLevel = findBuildingLevel(player.islands, 'workshop');

  // Build info for each building type
  const buildings: BuildingInfo[] = [];

  for (const [, config] of Object.entries(BUILDING_CONFIG)) {
    const existingBuilding = island.buildings.find((b) => b.type === config.id);
    const currentLevel = existingBuilding?.level || 0;
    const nextLevel = currentLevel + 1;

    // Check if building is currently in queue
    const queueItem = player.buildQueue.find(
      (q) => q.buildingType === config.id && q.status === 'building'
    );

    // Check requirements
    const requirementCheck = checkBuildingRequirements(config.id, player.islands);

    // Calculate costs and time for next level
    let upgradeCost: BuildingCost | null = null;
    let upgradeTime: number | null = null;
    let canUpgrade = false;

    if (currentLevel < config.maxLevel && requirementCheck.met) {
      upgradeCost = calculateBuildingCost(config, nextLevel);
      upgradeTime = calculateBuildingTime(config, nextLevel, workshopLevel, universeSpeed);
      canUpgrade = hasEnoughResources(resources, upgradeCost) && !queueItem;
    }

    buildings.push({
      type: config.id,
      name: config.name,
      description: config.description,
      category: config.category,
      currentLevel,
      maxLevel: config.maxLevel,
      upgradeCost,
      upgradeTime,
      canUpgrade,
      isBuilding: !!queueItem,
      completesAt: queueItem?.completesAt || null,
      requirements: requirementCheck,
    });
  }

  return { buildings };
}

/**
 * Start building or upgrading a building
 */
export async function startConstruction(
  playerId: string,
  islandId: string,
  buildingType: BuildingType
): Promise<{ queueItem: BuildQueueItem } | { error: string }> {
  // Validate building type
  const config = BUILDING_CONFIG[buildingType];
  if (!config) {
    return { error: 'INVALID_BUILDING_TYPE' };
  }

  // Verify ownership and get data
  const island = await prisma.island.findUnique({
    where: { id: islandId },
    include: {
      buildings: true,
      player: {
        include: {
          universe: { select: { speed: true } },
          islands: {
            include: { buildings: true },
          },
          buildQueue: {
            where: {
              status: 'building',
              islandId,
            },
          },
        },
      },
    },
  });

  if (!island) {
    return { error: 'ISLAND_NOT_FOUND' };
  }

  if (island.playerId !== playerId) {
    return { error: 'NOT_OWNER' };
  }

  const player = island.player!;
  const universeSpeed = player.universe.speed as UniverseSpeed;

  // Check if there's already a building in progress on this island
  if (player.buildQueue.length > 0) {
    return { error: 'BUILD_QUEUE_FULL' };
  }

  // Get current building level
  const existingBuilding = island.buildings.find((b) => b.type === buildingType);
  const currentLevel = existingBuilding?.level || 0;
  const targetLevel = currentLevel + 1;

  // Check max level
  if (currentLevel >= config.maxLevel) {
    return { error: 'MAX_LEVEL_REACHED' };
  }

  // Check requirements
  const requirementCheck = checkBuildingRequirements(buildingType, player.islands);
  if (!requirementCheck.met) {
    return { error: 'REQUIREMENTS_NOT_MET' };
  }

  // Calculate costs
  const costs = calculateBuildingCost(config, targetLevel);

  // Deduct resources
  const deductResult = await deductResources(playerId, costs);
  if (!deductResult.success) {
    return { error: deductResult.error || 'DEDUCT_FAILED' };
  }

  // Calculate build time
  const workshopLevel = findBuildingLevel(player.islands, 'workshop');
  const buildTimeSeconds = calculateBuildingTime(config, targetLevel, workshopLevel, universeSpeed);

  // Create build queue entry
  const now = new Date();
  const completesAt = new Date(now.getTime() + buildTimeSeconds * 1000);

  const queueEntry = await prisma.buildQueue.create({
    data: {
      playerId,
      islandId,
      buildingType,
      targetLevel,
      startedAt: now,
      completesAt,
      status: 'building',
    },
  });

  return {
    queueItem: {
      id: queueEntry.id,
      buildingType: queueEntry.buildingType,
      targetLevel: queueEntry.targetLevel,
      startedAt: queueEntry.startedAt,
      completesAt: queueEntry.completesAt,
      remainingSeconds: Math.max(0, Math.ceil((completesAt.getTime() - Date.now()) / 1000)),
    },
  };
}

/**
 * Check and complete any finished constructions for a player
 */
export async function processCompletedConstructions(playerId: string): Promise<{
  completed: Array<{ buildingType: string; level: number; islandId: string }>;
}> {
  const now = new Date();

  // Find all completed constructions
  const completedQueue = await prisma.buildQueue.findMany({
    where: {
      playerId,
      status: 'building',
      completesAt: { lte: now },
    },
  });

  const completed: Array<{ buildingType: string; level: number; islandId: string }> = [];

  for (const item of completedQueue) {
    // Use transaction to update building and queue atomically
    await prisma.$transaction(async (tx) => {
      // Check if building already exists
      const existingBuilding = await tx.building.findUnique({
        where: {
          islandId_type: {
            islandId: item.islandId,
            type: item.buildingType,
          },
        },
      });

      if (existingBuilding) {
        // Upgrade existing building
        await tx.building.update({
          where: { id: existingBuilding.id },
          data: { level: item.targetLevel },
        });
      } else {
        // Create new building
        await tx.building.create({
          data: {
            playerId: item.playerId,
            islandId: item.islandId,
            type: item.buildingType,
            level: item.targetLevel,
          },
        });
      }

      // Mark queue item as completed
      await tx.buildQueue.update({
        where: { id: item.id },
        data: { status: 'completed' },
      });
    });

    completed.push({
      buildingType: item.buildingType,
      level: item.targetLevel,
      islandId: item.islandId,
    });
  }

  return { completed };
}

/**
 * Cancel a construction in progress
 */
export async function cancelConstruction(
  playerId: string,
  queueItemId: string
): Promise<{ success: boolean; refund: BuildingCost } | { error: string }> {
  const queueItem = await prisma.buildQueue.findUnique({
    where: { id: queueItemId },
  });

  if (!queueItem) {
    return { error: 'QUEUE_ITEM_NOT_FOUND' };
  }

  if (queueItem.playerId !== playerId) {
    return { error: 'NOT_OWNER' };
  }

  if (queueItem.status !== 'building') {
    return { error: 'ALREADY_COMPLETED' };
  }

  const config = BUILDING_CONFIG[queueItem.buildingType as BuildingType];
  if (!config) {
    return { error: 'INVALID_BUILDING' };
  }

  // Calculate refund (50% of costs)
  const fullCost = calculateBuildingCost(config, queueItem.targetLevel);
  const refund: BuildingCost = {};

  for (const [resource, amount] of Object.entries(fullCost)) {
    if (amount !== undefined) {
      refund[resource as keyof BuildingCost] = Math.floor(amount * 0.5);
    }
  }

  // Cancel and refund
  await prisma.$transaction(async (tx) => {
    // Mark as cancelled
    await tx.buildQueue.update({
      where: { id: queueItemId },
      data: { status: 'cancelled' },
    });

    // Refund resources
    await tx.player.update({
      where: { id: playerId },
      data: {
        cloudOre: { increment: refund.cloudOre || 0 },
        aetherSteam: { increment: refund.aetherSteam || 0 },
        copperCog: { increment: refund.copperCog || 0 },
        skyWood: { increment: refund.skyWood || 0 },
      },
    });
  });

  return { success: true, refund };
}

/**
 * Get the current build queue for a player
 */
export async function getBuildQueue(playerId: string): Promise<{ queue: BuildQueueItem[] }> {
  const queue = await prisma.buildQueue.findMany({
    where: {
      playerId,
      status: 'building',
    },
    orderBy: { completesAt: 'asc' },
  });

  return {
    queue: queue.map((item) => ({
      id: item.id,
      buildingType: item.buildingType,
      targetLevel: item.targetLevel,
      startedAt: item.startedAt,
      completesAt: item.completesAt,
      remainingSeconds: Math.max(0, Math.ceil((item.completesAt.getTime() - Date.now()) / 1000)),
    })),
  };
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Check if building requirements are met
 */
function checkBuildingRequirements(
  buildingType: BuildingType,
  islands: Array<{ buildings: Array<{ type: string; level: number }> }>
): { met: boolean; details: string[] } {
  const config = BUILDING_CONFIG[buildingType];
  if (!config.requirements) {
    return { met: true, details: [] };
  }

  const details: string[] = [];
  let met = true;

  // Check command center level requirement
  if (config.requirements.commandCenterLevel) {
    const ccLevel = findBuildingLevel(islands, 'command_center');
    if (ccLevel < config.requirements.commandCenterLevel) {
      met = false;
      details.push(
        `Kommandozentrale Level ${config.requirements.commandCenterLevel} benötigt (aktuell: ${ccLevel})`
      );
    }
  }

  // Check other building requirements
  if (config.requirements.building) {
    const reqBuilding = config.requirements.building;
    const reqConfig = BUILDING_CONFIG[reqBuilding.type];
    const currentLevel = findBuildingLevel(islands, reqBuilding.type);

    if (currentLevel < reqBuilding.level) {
      met = false;
      details.push(
        `${reqConfig.name} Level ${reqBuilding.level} benötigt (aktuell: ${currentLevel})`
      );
    }
  }

  return { met, details };
}

/**
 * Find the level of a building type across all islands
 */
function findBuildingLevel(
  islands: Array<{ buildings: Array<{ type: string; level: number }> }>,
  buildingType: string
): number {
  for (const island of islands) {
    const building = island.buildings.find((b) => b.type === buildingType);
    if (building) {
      return building.level;
    }
  }
  return 0;
}
