/**
 * Himmelsschmiede - Map Generator
 *
 * Generates organic archipelago-style maps with X/Y coordinates.
 * Creates island clusters separated by "cloud seas" for strategic gameplay.
 */

import { determineIslandType, type IslandType } from './gameConfig';

// =============================================================================
// TYPES
// =============================================================================

export interface Point {
  x: number;
  y: number;
}

export interface GeneratedIsland {
  x: number;
  y: number;
  type: IslandType;
  name: string;
}

// =============================================================================
// MAP CONFIGURATION
// =============================================================================

export const MAP_GENERATOR_CONFIG = {
  // Map dimensions (from 0,0 to MAP_SIZE,MAP_SIZE)
  MAP_SIZE: 1000,

  // Number of archipelagos (island clusters) to generate
  CLUSTER_COUNT: 15,

  // Islands per archipelago
  ISLANDS_PER_CLUSTER: 40,

  // How far islands spread from cluster center (radius)
  CLUSTER_SPREAD: 80,

  // Minimum distance between cluster centers
  MIN_CLUSTER_DISTANCE: 150,

  // Border padding (keep clusters away from edges)
  BORDER_PADDING: 100,
} as const;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Calculate Euclidean distance between two points
 */
function distance(p1: Point, p2: Point): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Generate a random point within bounds
 */
function randomPoint(min: number, max: number): Point {
  return {
    x: Math.floor(Math.random() * (max - min)) + min,
    y: Math.floor(Math.random() * (max - min)) + min,
  };
}

/**
 * Check if a position is already occupied
 */
function isPositionOccupied(
  x: number,
  y: number,
  occupiedPositions: Set<string>
): boolean {
  return occupiedPositions.has(`${x},${y}`);
}

/**
 * Generate cluster centers with minimum distance constraint
 */
function generateClusterCenters(
  count: number,
  mapSize: number,
  padding: number,
  minDistance: number
): Point[] {
  const centers: Point[] = [];
  const maxAttempts = count * 10;
  let attempts = 0;

  while (centers.length < count && attempts < maxAttempts) {
    attempts++;
    const candidate = randomPoint(padding, mapSize - padding);

    // Check if this point is far enough from all existing centers
    const tooClose = centers.some(center => distance(center, candidate) < minDistance);

    if (!tooClose) {
      centers.push(candidate);
    }
  }

  return centers;
}

// =============================================================================
// MAIN GENERATOR
// =============================================================================

/**
 * Generate an organic archipelago-style map
 *
 * Creates island clusters (archipelagos) distributed across the map.
 * Islands within a cluster are close together, creating strategic regions.
 * Empty "cloud seas" separate clusters, making territory control important.
 *
 * @returns Array of generated islands with coordinates and types
 */
export function generateArchipelagoMap(): GeneratedIsland[] {
  const {
    MAP_SIZE,
    CLUSTER_COUNT,
    ISLANDS_PER_CLUSTER,
    CLUSTER_SPREAD,
    MIN_CLUSTER_DISTANCE,
    BORDER_PADDING,
  } = MAP_GENERATOR_CONFIG;

  const islands: GeneratedIsland[] = [];
  const occupiedPositions = new Set<string>();

  // Step 1: Generate cluster centers
  const clusterCenters = generateClusterCenters(
    CLUSTER_COUNT,
    MAP_SIZE,
    BORDER_PADDING,
    MIN_CLUSTER_DISTANCE
  );

  console.log(`Generated ${clusterCenters.length} cluster centers`);

  // Step 2: For each cluster, generate islands around the center
  for (let clusterIndex = 0; clusterIndex < clusterCenters.length; clusterIndex++) {
    const center = clusterCenters[clusterIndex];
    let islandsCreated = 0;
    let attempts = 0;
    const maxAttemptsPerCluster = ISLANDS_PER_CLUSTER * 5;

    while (islandsCreated < ISLANDS_PER_CLUSTER && attempts < maxAttemptsPerCluster) {
      attempts++;

      // Generate offset from center using Gaussian-like distribution
      // This creates denser clusters near the center, sparse at edges
      const offsetX = Math.floor((Math.random() - 0.5) * 2 * CLUSTER_SPREAD);
      const offsetY = Math.floor((Math.random() - 0.5) * 2 * CLUSTER_SPREAD);

      const x = Math.max(0, Math.min(MAP_SIZE, center.x + offsetX));
      const y = Math.max(0, Math.min(MAP_SIZE, center.y + offsetY));

      // Skip if position is already occupied
      if (isPositionOccupied(x, y, occupiedPositions)) {
        continue;
      }

      // Determine island type based on position seed
      // This creates regional variation (some areas richer in certain resources)
      const seed = x * 1000 + y;
      const type = determineIslandType(seed);

      islands.push({
        x,
        y,
        type,
        name: 'Unentdecktes Eiland',
      });

      occupiedPositions.add(`${x},${y}`);
      islandsCreated++;
    }

    console.log(`Cluster ${clusterIndex + 1}: Generated ${islandsCreated} islands`);
  }

  console.log(`Total islands generated: ${islands.length}`);
  return islands;
}

/**
 * Generate additional islands for dynamic expansion
 *
 * When a universe runs out of available islands, this function generates
 * a new cluster in an empty region of the map.
 *
 * @param existingIslands - Current islands to avoid overlap
 * @returns Array of new islands
 */
export function generateAdditionalCluster(
  existingIslands: Array<{ x: number; y: number }>
): GeneratedIsland[] {
  const { MAP_SIZE, ISLANDS_PER_CLUSTER, CLUSTER_SPREAD, BORDER_PADDING } =
    MAP_GENERATOR_CONFIG;

  const occupiedPositions = new Set<string>(
    existingIslands.map(island => `${island.x},${island.y}`)
  );

  // Find existing cluster centers (approximate)
  const existingCenters = existingIslands.map(island => ({ x: island.x, y: island.y }));

  // Generate a new cluster center far from existing islands
  let center: Point | null = null;
  let attempts = 0;
  const maxAttempts = 100;

  while (!center && attempts < maxAttempts) {
    attempts++;
    const candidate = randomPoint(BORDER_PADDING, MAP_SIZE - BORDER_PADDING);

    // Check if this is far enough from all existing islands
    const minDistanceToExisting = existingCenters.reduce((min, existing) => {
      const dist = distance(candidate, existing);
      return Math.min(min, dist);
    }, Infinity);

    if (minDistanceToExisting > CLUSTER_SPREAD * 2) {
      center = candidate;
    }
  }

  if (!center) {
    // Fallback: random position if we can't find an ideal spot
    center = randomPoint(BORDER_PADDING, MAP_SIZE - BORDER_PADDING);
  }

  // Generate islands around this new center
  const newIslands: GeneratedIsland[] = [];
  let islandsCreated = 0;
  attempts = 0;

  while (islandsCreated < ISLANDS_PER_CLUSTER && attempts < ISLANDS_PER_CLUSTER * 5) {
    attempts++;

    const offsetX = Math.floor((Math.random() - 0.5) * 2 * CLUSTER_SPREAD);
    const offsetY = Math.floor((Math.random() - 0.5) * 2 * CLUSTER_SPREAD);

    const x = Math.max(0, Math.min(MAP_SIZE, center.x + offsetX));
    const y = Math.max(0, Math.min(MAP_SIZE, center.y + offsetY));

    if (isPositionOccupied(x, y, occupiedPositions)) {
      continue;
    }

    const seed = x * 1000 + y;
    const type = determineIslandType(seed);

    newIslands.push({
      x,
      y,
      type,
      name: 'Unentdecktes Eiland',
    });

    occupiedPositions.add(`${x},${y}`);
    islandsCreated++;
  }

  console.log(`Generated additional cluster with ${newIslands.length} islands`);
  return newIslands;
}

/**
 * Calculate real distance between two coordinates (Pythagorean theorem)
 *
 * @param x1 - Start X
 * @param y1 - Start Y
 * @param x2 - End X
 * @param y2 - End Y
 * @returns Distance in map units
 */
export function calculateDistance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate flight time between two coordinates
 *
 * @param x1 - Start X
 * @param y1 - Start Y
 * @param x2 - End X
 * @param y2 - End Y
 * @param shipSpeed - Ship speed (units per minute)
 * @returns Flight time in minutes
 */
export function calculateFlightTime(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  shipSpeed: number
): number {
  const dist = calculateDistance(x1, y1, x2, y2);
  return Math.ceil(dist / shipSpeed);
}
