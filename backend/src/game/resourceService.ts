/**
 * Resource Service
 *
 * Handles lazy resource calculation - resources are calculated on-demand
 * based on production buildings and time elapsed since last update.
 */

import { prisma } from '../db';
import {
  RESOURCES,
  BUILDING_CONFIG,
  ISLAND_CONFIG,
  UNIVERSE_SPEED_CONFIG,
  calculateProduction,
  calculateStorageCapacity,
  type ResourceType,
  type BuildingType,
  type IslandType,
  type UniverseSpeed,
} from './gameConfig';

// =============================================================================
// TYPES
// =============================================================================

export interface ResourceSnapshot {
  cloudOre: number;
  aetherSteam: number;
  copperCog: number;
  skyWood: number;
  storageCapacity: number;
  production: {
    cloudOre: number;
    aetherSteam: number;
    copperCog: number;
    skyWood: number;
  };
  lastUpdated: Date;
}

interface PlayerWithBuildings {
  id: string;
  cloudOre: number;
  aetherSteam: number;
  copperCog: number;
  skyWood: number;
  resourcesUpdatedAt: Date;
  universe: {
    speed: string;
  };
  islands: Array<{
    type: string;
    buildings: Array<{
      type: string;
      level: number;
    }>;
  }>;
}

// =============================================================================
// SERVICE FUNCTIONS
// =============================================================================

/**
 * Get current resources for a player (lazy calculation)
 *
 * This calculates resources based on:
 * 1. Last stored resource values
 * 2. Time elapsed since last update
 * 3. Production from all buildings
 * 4. Consumption from buildings that consume resources
 * 5. Storage capacity limits
 */
export async function getPlayerResources(playerId: string): Promise<ResourceSnapshot | { error: string }> {
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      universe: {
        select: { speed: true },
      },
      islands: {
        where: { playerId },
        include: {
          buildings: true,
        },
      },
    },
  });

  if (!player) {
    return { error: 'PLAYER_NOT_FOUND' };
  }

  return calculateResources(player);
}

/**
 * Calculate resources without fetching from DB (for internal use)
 */
export function calculateResources(player: PlayerWithBuildings): ResourceSnapshot {
  const now = new Date();
  const hoursSinceUpdate = (now.getTime() - player.resourcesUpdatedAt.getTime()) / 3600000;
  const universeSpeed = player.universe.speed as UniverseSpeed;

  // Calculate production rates from all buildings
  const production = calculateTotalProduction(player.islands, universeSpeed);

  // Calculate consumption from buildings
  const consumption = calculateTotalConsumption(player.islands, universeSpeed);

  // Net production
  const netProduction = {
    cloudOre: Math.max(0, production.cloudOre - consumption.cloudOre),
    aetherSteam: Math.max(0, production.aetherSteam - consumption.aetherSteam),
    copperCog: Math.max(0, production.copperCog - consumption.copperCog),
    skyWood: Math.max(0, production.skyWood - consumption.skyWood),
  };

  // Calculate storage capacity
  const storageCapacity = calculateTotalStorage(player.islands);

  // Calculate current resources (capped at storage)
  const currentResources = {
    cloudOre: Math.min(
      storageCapacity,
      player.cloudOre + netProduction.cloudOre * hoursSinceUpdate
    ),
    aetherSteam: Math.min(
      storageCapacity,
      player.aetherSteam + netProduction.aetherSteam * hoursSinceUpdate
    ),
    copperCog: Math.min(
      storageCapacity,
      player.copperCog + netProduction.copperCog * hoursSinceUpdate
    ),
    skyWood: Math.min(
      storageCapacity,
      player.skyWood + netProduction.skyWood * hoursSinceUpdate
    ),
  };

  return {
    ...currentResources,
    storageCapacity,
    production: netProduction,
    lastUpdated: player.resourcesUpdatedAt,
  };
}

/**
 * Update stored resources in database (call before resource-changing operations)
 */
export async function syncResources(playerId: string): Promise<ResourceSnapshot | { error: string }> {
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: {
      universe: {
        select: { speed: true },
      },
      islands: {
        where: { playerId },
        include: {
          buildings: true,
        },
      },
    },
  });

  if (!player) {
    return { error: 'PLAYER_NOT_FOUND' };
  }

  const resources = calculateResources(player);

  // Update the database with current calculated values
  await prisma.player.update({
    where: { id: playerId },
    data: {
      cloudOre: resources.cloudOre,
      aetherSteam: resources.aetherSteam,
      copperCog: resources.copperCog,
      skyWood: resources.skyWood,
      resourcesUpdatedAt: new Date(),
    },
  });

  return resources;
}

/**
 * Deduct resources from a player (e.g., for building construction)
 */
export async function deductResources(
  playerId: string,
  costs: {
    cloudOre?: number;
    aetherSteam?: number;
    copperCog?: number;
    skyWood?: number;
  }
): Promise<{ success: boolean; error?: string; resources?: ResourceSnapshot }> {
  // First sync resources to get current values
  const syncResult = await syncResources(playerId);

  if ('error' in syncResult) {
    return { success: false, error: syncResult.error };
  }

  // Check if player has enough resources
  const cloudOreCost = costs.cloudOre || 0;
  const aetherSteamCost = costs.aetherSteam || 0;
  const copperCogCost = costs.copperCog || 0;
  const skyWoodCost = costs.skyWood || 0;

  if (
    syncResult.cloudOre < cloudOreCost ||
    syncResult.aetherSteam < aetherSteamCost ||
    syncResult.copperCog < copperCogCost ||
    syncResult.skyWood < skyWoodCost
  ) {
    return { success: false, error: 'INSUFFICIENT_RESOURCES' };
  }

  // Deduct resources
  const updated = await prisma.player.update({
    where: { id: playerId },
    data: {
      cloudOre: { decrement: cloudOreCost },
      aetherSteam: { decrement: aetherSteamCost },
      copperCog: { decrement: copperCogCost },
      skyWood: { decrement: skyWoodCost },
      resourcesUpdatedAt: new Date(),
    },
  });

  return {
    success: true,
    resources: {
      cloudOre: updated.cloudOre,
      aetherSteam: updated.aetherSteam,
      copperCog: updated.copperCog,
      skyWood: updated.skyWood,
      storageCapacity: syncResult.storageCapacity,
      production: syncResult.production,
      lastUpdated: updated.resourcesUpdatedAt,
    },
  };
}

/**
 * Add resources to a player (e.g., from loot or trade)
 */
export async function addResources(
  playerId: string,
  amounts: {
    cloudOre?: number;
    aetherSteam?: number;
    copperCog?: number;
    skyWood?: number;
  }
): Promise<{ success: boolean; error?: string }> {
  // First sync resources
  const syncResult = await syncResources(playerId);

  if ('error' in syncResult) {
    return { success: false, error: syncResult.error };
  }

  const storageCapacity = syncResult.storageCapacity;

  // Add resources, capped at storage
  await prisma.player.update({
    where: { id: playerId },
    data: {
      cloudOre: Math.min(storageCapacity, syncResult.cloudOre + (amounts.cloudOre || 0)),
      aetherSteam: Math.min(storageCapacity, syncResult.aetherSteam + (amounts.aetherSteam || 0)),
      copperCog: Math.min(storageCapacity, syncResult.copperCog + (amounts.copperCog || 0)),
      skyWood: Math.min(storageCapacity, syncResult.skyWood + (amounts.skyWood || 0)),
      resourcesUpdatedAt: new Date(),
    },
  });

  return { success: true };
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Calculate total production from all islands and buildings
 */
function calculateTotalProduction(
  islands: Array<{
    type: string;
    buildings: Array<{ type: string; level: number }>;
  }>,
  universeSpeed: UniverseSpeed
): Record<string, number> {
  const production: Record<string, number> = {
    cloudOre: 0,
    aetherSteam: 0,
    copperCog: 0,
    skyWood: 0,
  };

  for (const island of islands) {
    const islandConfig = ISLAND_CONFIG[island.type as IslandType];
    const islandBonus = islandConfig?.bonus || {};

    for (const building of island.buildings) {
      const config = BUILDING_CONFIG[building.type as BuildingType];

      if (config?.production) {
        const resourceKey = resourceTypeToKey(config.production.resource);
        const bonus = islandBonus[config.production.resource] || 0;
        const amount = calculateProduction(config, building.level, bonus, universeSpeed);

        production[resourceKey] += amount;
      }
    }
  }

  return production;
}

/**
 * Calculate total consumption from all buildings
 */
function calculateTotalConsumption(
  islands: Array<{
    type: string;
    buildings: Array<{ type: string; level: number }>;
  }>,
  universeSpeed: UniverseSpeed
): Record<string, number> {
  const consumption: Record<string, number> = {
    cloudOre: 0,
    aetherSteam: 0,
    copperCog: 0,
    skyWood: 0,
  };

  const speedConfig = UNIVERSE_SPEED_CONFIG[universeSpeed];

  for (const island of islands) {
    for (const building of island.buildings) {
      const config = BUILDING_CONFIG[building.type as BuildingType];

      if (config?.consumption) {
        const resourceKey = resourceTypeToKey(config.consumption.resource);
        // Consumption scales with level and universe speed
        const amount =
          config.consumption.baseAmount *
          building.level *
          speedConfig.productionFactor;

        consumption[resourceKey] += amount;
      }
    }
  }

  return consumption;
}

/**
 * Calculate total storage capacity from all warehouses
 */
function calculateTotalStorage(
  islands: Array<{
    type: string;
    buildings: Array<{ type: string; level: number }>;
  }>
): number {
  let totalWarehouseLevel = 0;

  for (const island of islands) {
    for (const building of island.buildings) {
      if (building.type === 'warehouse') {
        totalWarehouseLevel += building.level;
      }
    }
  }

  return calculateStorageCapacity(totalWarehouseLevel);
}

/**
 * Convert resource type enum to player field key
 */
function resourceTypeToKey(resource: ResourceType): string {
  switch (resource) {
    case RESOURCES.CLOUD_ORE:
      return 'cloudOre';
    case RESOURCES.AETHER_STEAM:
      return 'aetherSteam';
    case RESOURCES.COPPER_COG:
      return 'copperCog';
    case RESOURCES.SKY_WOOD:
      return 'skyWood';
    default:
      return 'cloudOre';
  }
}

/**
 * Check if player has enough resources for a cost
 */
export function hasEnoughResources(
  resources: ResourceSnapshot,
  costs: {
    cloudOre?: number;
    aetherSteam?: number;
    copperCog?: number;
    skyWood?: number;
  }
): boolean {
  return (
    resources.cloudOre >= (costs.cloudOre || 0) &&
    resources.aetherSteam >= (costs.aetherSteam || 0) &&
    resources.copperCog >= (costs.copperCog || 0) &&
    resources.skyWood >= (costs.skyWood || 0)
  );
}
