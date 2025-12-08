/**
 * Himmelsschmiede - Game Configuration
 *
 * Zentrale Konfigurationsdatei für alle Spielmechaniken.
 * Alle Werte sind hier definiert, um einfaches Balancing zu ermöglichen.
 */

// =============================================================================
// RESOURCE TYPES
// =============================================================================

export const RESOURCES = {
  CLOUD_ORE: 'cloud_ore',       // Wolkenerz - Grundbaustoff
  AETHER_STEAM: 'aether_steam', // Ätherdampf - Energie/Antrieb
  COPPER_COG: 'copper_cog',     // Kupferzahn - Mechanik/Präzision
  SKY_WOOD: 'sky_wood',         // Himmelsholz - Organische Strukturen
} as const;

export type ResourceType = typeof RESOURCES[keyof typeof RESOURCES];

export const RESOURCE_CONFIG = {
  [RESOURCES.CLOUD_ORE]: {
    id: RESOURCES.CLOUD_ORE,
    name: 'Wolkenerz',
    description: 'Abgebaut aus schwebenden Felsen. Grundbaustoff für Gebäude und Schiffsrümpfe.',
    icon: 'ite',
    color: '#A0A0A0',
  },
  [RESOURCES.AETHER_STEAM]: {
    id: RESOURCES.AETHER_STEAM,
    name: 'Ätherdampf',
    description: 'Kondensiert aus Wolken. Treibt Maschinen und Schiffe an.',
    icon: '♨️',
    color: '#87CEEB',
  },
  [RESOURCES.COPPER_COG]: {
    id: RESOURCES.COPPER_COG,
    name: 'Kupferzahn',
    description: 'In Schmieden verarbeitet. Für Zahnräder und präzise Mechanik.',
    icon: '⚙️',
    color: '#B87333',
  },
  [RESOURCES.SKY_WOOD]: {
    id: RESOURCES.SKY_WOOD,
    name: 'Himmelsholz',
    description: 'Geerntet von Luftwurzelbäumen. Für Schiffsbau und Strukturen.',
    icon: '🌳',
    color: '#8B7355',
  },
} as const;

// Starting resources for new players
export const STARTING_RESOURCES = {
  [RESOURCES.CLOUD_ORE]: 500,
  [RESOURCES.AETHER_STEAM]: 500,
  [RESOURCES.COPPER_COG]: 0,
  [RESOURCES.SKY_WOOD]: 300,
} as const;

// Base storage capacity
export const BASE_STORAGE_CAPACITY = 1000;
export const STORAGE_PER_LEVEL = 500;

// =============================================================================
// BUILDING TYPES
// =============================================================================

export const BUILDINGS = {
  // Production Buildings
  ORE_EXTRACTOR: 'ore_extractor',
  CLOUD_CATCHER: 'cloud_catcher',
  COGWHEEL_FORGE: 'cogwheel_forge',
  TREE_GARDEN: 'tree_garden',

  // Infrastructure Buildings
  COMMAND_CENTER: 'command_center',
  WAREHOUSE: 'warehouse',
  WORKSHOP: 'workshop',
  ACADEMY: 'academy',

  // Military Buildings
  AIRSHIP_YARD: 'airship_yard',
  FLAK_TOWER: 'flak_tower',
  RADAR_STATION: 'radar_station',
} as const;

export type BuildingType = typeof BUILDINGS[keyof typeof BUILDINGS];

// BuildingCost uses camelCase keys to match Prisma model fields
export interface BuildingCost {
  cloudOre?: number;
  aetherSteam?: number;
  copperCog?: number;
  skyWood?: number;
}

// Config cost type allows snake_case keys from RESOURCES constants
export type ConfigCost = Partial<Record<ResourceType, number>>;

export interface BuildingProduction {
  resource: ResourceType;
  baseAmount: number;        // Per hour at level 1
  productionFactor: number;  // Multiplier per level
}

export interface BuildingConsumption {
  resource: ResourceType;
  baseAmount: number;        // Per hour at level 1
}

export interface BuildingConfig {
  id: BuildingType;
  name: string;
  description: string;
  category: 'production' | 'infrastructure' | 'military';
  baseCost: ConfigCost;       // Uses snake_case keys from RESOURCES constants
  costFactor: number;         // Cost multiplier per level: cost * factor^(level-1)
  baseTime: number;           // Build time in seconds for level 1
  timeFactor: number;         // Time multiplier per level
  maxLevel: number;
  production?: BuildingProduction;
  consumption?: BuildingConsumption;
  effects?: {
    buildSpeedBonus?: number;      // Per level (e.g., 0.03 = 3% faster)
    storageBonus?: number;         // Per level
    radarRange?: number;           // Minutes of warning per level
  };
  requirements?: {
    building?: { type: BuildingType; level: number };
    commandCenterLevel?: number;
  };
}

export const BUILDING_CONFIG: Record<BuildingType, BuildingConfig> = {
  // ==========================================================================
  // PRODUCTION BUILDINGS
  // ==========================================================================

  [BUILDINGS.ORE_EXTRACTOR]: {
    id: BUILDINGS.ORE_EXTRACTOR,
    name: 'Erzschürfer',
    description: 'Extrahiert Wolkenerz aus den schwebenden Felsen deiner Insel.',
    category: 'production',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 50,
      [RESOURCES.SKY_WOOD]: 30,
    },
    costFactor: 1.5,
    baseTime: 120,      // 2 minutes
    timeFactor: 1.2,
    maxLevel: 30,
    production: {
      resource: RESOURCES.CLOUD_ORE,
      baseAmount: 30,   // 30 per hour at level 1
      productionFactor: 1.1,
    },
  },

  [BUILDINGS.CLOUD_CATCHER]: {
    id: BUILDINGS.CLOUD_CATCHER,
    name: 'Wolkenfänger',
    description: 'Kondensiert Ätherdampf aus den umliegenden Wolken.',
    category: 'production',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 40,
      [RESOURCES.SKY_WOOD]: 40,
    },
    costFactor: 1.5,
    baseTime: 120,
    timeFactor: 1.2,
    maxLevel: 30,
    production: {
      resource: RESOURCES.AETHER_STEAM,
      baseAmount: 25,
      productionFactor: 1.1,
    },
  },

  [BUILDINGS.COGWHEEL_FORGE]: {
    id: BUILDINGS.COGWHEEL_FORGE,
    name: 'Zahnradschmiede',
    description: 'Verarbeitet Wolkenerz zu präzisen Kupferzahn-Komponenten.',
    category: 'production',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 100,
      [RESOURCES.AETHER_STEAM]: 50,
      [RESOURCES.SKY_WOOD]: 30,
    },
    costFactor: 1.5,
    baseTime: 300,      // 5 minutes
    timeFactor: 1.2,
    maxLevel: 25,
    production: {
      resource: RESOURCES.COPPER_COG,
      baseAmount: 15,
      productionFactor: 1.1,
    },
    consumption: {
      resource: RESOURCES.CLOUD_ORE,
      baseAmount: 10,   // Consumes 10 ore per hour at level 1
    },
    requirements: {
      commandCenterLevel: 3,
      building: { type: BUILDINGS.ORE_EXTRACTOR, level: 2 },
    },
  },

  [BUILDINGS.TREE_GARDEN]: {
    id: BUILDINGS.TREE_GARDEN,
    name: 'Baumgarten',
    description: 'Züchtet Luftwurzelbäume für wertvolles Himmelsholz.',
    category: 'production',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 30,
      [RESOURCES.AETHER_STEAM]: 20,
      [RESOURCES.SKY_WOOD]: 50,
    },
    costFactor: 1.5,
    baseTime: 180,      // 3 minutes
    timeFactor: 1.2,
    maxLevel: 30,
    production: {
      resource: RESOURCES.SKY_WOOD,
      baseAmount: 20,
      productionFactor: 1.1,
    },
    consumption: {
      resource: RESOURCES.AETHER_STEAM,
      baseAmount: 5,
    },
  },

  // ==========================================================================
  // INFRASTRUCTURE BUILDINGS
  // ==========================================================================

  [BUILDINGS.COMMAND_CENTER]: {
    id: BUILDINGS.COMMAND_CENTER,
    name: 'Kommandozentrale',
    description: 'Das Herz deiner Insel. Höhere Stufen ermöglichen mehr Gebäude.',
    category: 'infrastructure',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 200,
      [RESOURCES.AETHER_STEAM]: 100,
      [RESOURCES.COPPER_COG]: 100,
      [RESOURCES.SKY_WOOD]: 150,
    },
    costFactor: 1.6,
    baseTime: 600,      // 10 minutes
    timeFactor: 1.3,
    maxLevel: 20,
  },

  [BUILDINGS.WAREHOUSE]: {
    id: BUILDINGS.WAREHOUSE,
    name: 'Lagerhalle',
    description: 'Erhöht die Lagerkapazität für alle Ressourcen.',
    category: 'infrastructure',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 100,
      [RESOURCES.SKY_WOOD]: 50,
    },
    costFactor: 1.5,
    baseTime: 180,
    timeFactor: 1.2,
    maxLevel: 20,
    effects: {
      storageBonus: STORAGE_PER_LEVEL,
    },
  },

  [BUILDINGS.WORKSHOP]: {
    id: BUILDINGS.WORKSHOP,
    name: 'Werkstatt',
    description: 'Erfahrene Ingenieure beschleunigen alle Bauprojekte.',
    category: 'infrastructure',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 150,
      [RESOURCES.AETHER_STEAM]: 80,
      [RESOURCES.COPPER_COG]: 100,
    },
    costFactor: 1.5,
    baseTime: 480,      // 8 minutes
    timeFactor: 1.2,
    maxLevel: 15,
    effects: {
      buildSpeedBonus: 0.03,  // 3% faster per level
    },
    requirements: {
      commandCenterLevel: 3,
    },
  },

  [BUILDINGS.ACADEMY]: {
    id: BUILDINGS.ACADEMY,
    name: 'Akademie',
    description: 'Ermöglicht die Erforschung neuer Technologien.',
    category: 'infrastructure',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 200,
      [RESOURCES.AETHER_STEAM]: 150,
      [RESOURCES.COPPER_COG]: 200,
      [RESOURCES.SKY_WOOD]: 100,
    },
    costFactor: 1.6,
    baseTime: 900,      // 15 minutes
    timeFactor: 1.3,
    maxLevel: 15,
    requirements: {
      commandCenterLevel: 5,
      building: { type: BUILDINGS.WORKSHOP, level: 3 },
    },
  },

  // ==========================================================================
  // MILITARY BUILDINGS
  // ==========================================================================

  [BUILDINGS.AIRSHIP_YARD]: {
    id: BUILDINGS.AIRSHIP_YARD,
    name: 'Luftwerft',
    description: 'Hier werden Luftschiffe aller Art gebaut.',
    category: 'military',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 300,
      [RESOURCES.AETHER_STEAM]: 200,
      [RESOURCES.COPPER_COG]: 150,
      [RESOURCES.SKY_WOOD]: 200,
    },
    costFactor: 1.6,
    baseTime: 1200,     // 20 minutes
    timeFactor: 1.3,
    maxLevel: 15,
    requirements: {
      commandCenterLevel: 5,
      building: { type: BUILDINGS.COGWHEEL_FORGE, level: 3 },
    },
  },

  [BUILDINGS.FLAK_TOWER]: {
    id: BUILDINGS.FLAK_TOWER,
    name: 'Flakturm',
    description: 'Stationäre Verteidigung gegen feindliche Luftschiffe.',
    category: 'military',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 150,
      [RESOURCES.AETHER_STEAM]: 100,
      [RESOURCES.COPPER_COG]: 80,
    },
    costFactor: 1.5,
    baseTime: 600,
    timeFactor: 1.2,
    maxLevel: 20,
    requirements: {
      commandCenterLevel: 7,
      building: { type: BUILDINGS.AIRSHIP_YARD, level: 2 },
    },
  },

  [BUILDINGS.RADAR_STATION]: {
    id: BUILDINGS.RADAR_STATION,
    name: 'Radarstation',
    description: 'Erkennt einfliegende Feinde frühzeitig.',
    category: 'military',
    baseCost: {
      [RESOURCES.CLOUD_ORE]: 100,
      [RESOURCES.AETHER_STEAM]: 150,
      [RESOURCES.COPPER_COG]: 200,
    },
    costFactor: 1.5,
    baseTime: 720,      // 12 minutes
    timeFactor: 1.2,
    maxLevel: 10,
    effects: {
      radarRange: 15,   // 15 minutes warning per level
    },
    requirements: {
      commandCenterLevel: 7,
      building: { type: BUILDINGS.ACADEMY, level: 2 },
    },
  },
};

// =============================================================================
// SHIP TYPES (Phase 2)
// =============================================================================

export const SHIPS = {
  // Transport
  CLOUD_BARGE: 'cloud_barge',
  CARGO_ZEPPELIN: 'cargo_zeppelin',
  TRADE_CRUISER: 'trade_cruiser',

  // Combat
  SCOUT: 'scout',
  GUNBOAT: 'gunboat',
  ARMORED_ZEPPELIN: 'armored_zeppelin',
  BATTLECRUISER: 'battlecruiser',

  // Special
  SETTLER_SHIP: 'settler_ship',
  SPY_STEAMER: 'spy_steamer',
  REPAIR_STEAMER: 'repair_steamer',
} as const;

export type ShipType = typeof SHIPS[keyof typeof SHIPS];

export interface ShipConfig {
  id: ShipType;
  name: string;
  description: string;
  category: 'transport' | 'combat' | 'special';
  cost: ConfigCost;           // Uses snake_case keys from RESOURCES constants
  buildTime: number;          // Seconds
  capacity: number;           // Cargo capacity
  speed: number;              // Units per minute
  attack: number;
  defense: number;
  hp: number;
  requirements: {
    airshipYardLevel: number;
    research?: { type: string; level: number };
  };
}

export const SHIP_CONFIG: Record<ShipType, ShipConfig> = {
  // Transport Ships
  [SHIPS.CLOUD_BARGE]: {
    id: SHIPS.CLOUD_BARGE,
    name: 'Wolkenbarke',
    description: 'Kleines, schnelles Transportschiff.',
    category: 'transport',
    cost: {
      [RESOURCES.CLOUD_ORE]: 200,
      [RESOURCES.AETHER_STEAM]: 100,
      [RESOURCES.SKY_WOOD]: 150,
    },
    buildTime: 600,
    capacity: 500,
    speed: 100,
    attack: 0,
    defense: 5,
    hp: 100,
    requirements: { airshipYardLevel: 1 },
  },

  [SHIPS.CARGO_ZEPPELIN]: {
    id: SHIPS.CARGO_ZEPPELIN,
    name: 'Frachtzeppelin',
    description: 'Großer Transporter mit hoher Kapazität.',
    category: 'transport',
    cost: {
      [RESOURCES.CLOUD_ORE]: 500,
      [RESOURCES.AETHER_STEAM]: 300,
      [RESOURCES.SKY_WOOD]: 400,
    },
    buildTime: 1800,
    capacity: 2000,
    speed: 60,
    attack: 0,
    defense: 10,
    hp: 300,
    requirements: { airshipYardLevel: 3 },
  },

  [SHIPS.TRADE_CRUISER]: {
    id: SHIPS.TRADE_CRUISER,
    name: 'Handelskreuzer',
    description: 'Bewaffneter Großtransporter für weite Strecken.',
    category: 'transport',
    cost: {
      [RESOURCES.CLOUD_ORE]: 1200,
      [RESOURCES.AETHER_STEAM]: 800,
      [RESOURCES.SKY_WOOD]: 1000,
    },
    buildTime: 3600,
    capacity: 5000,
    speed: 80,
    attack: 20,
    defense: 30,
    hp: 500,
    requirements: { airshipYardLevel: 5 },
  },

  // Combat Ships
  [SHIPS.SCOUT]: {
    id: SHIPS.SCOUT,
    name: 'Aufklärer',
    description: 'Schnelles, leicht bewaffnetes Erkundungsschiff.',
    category: 'combat',
    cost: {
      [RESOURCES.CLOUD_ORE]: 100,
      [RESOURCES.AETHER_STEAM]: 50,
      [RESOURCES.COPPER_COG]: 50,
    },
    buildTime: 300,
    capacity: 50,
    speed: 150,
    attack: 10,
    defense: 5,
    hp: 50,
    requirements: { airshipYardLevel: 1 },
  },

  [SHIPS.GUNBOAT]: {
    id: SHIPS.GUNBOAT,
    name: 'Kanonenboot',
    description: 'Wendiges Kampfschiff mit guter Feuerkraft.',
    category: 'combat',
    cost: {
      [RESOURCES.CLOUD_ORE]: 400,
      [RESOURCES.AETHER_STEAM]: 200,
      [RESOURCES.COPPER_COG]: 300,
      [RESOURCES.SKY_WOOD]: 200,
    },
    buildTime: 1200,
    capacity: 100,
    speed: 100,
    attack: 50,
    defense: 30,
    hp: 200,
    requirements: { airshipYardLevel: 3 },
  },

  [SHIPS.ARMORED_ZEPPELIN]: {
    id: SHIPS.ARMORED_ZEPPELIN,
    name: 'Panzerzeppelin',
    description: 'Schwer gepanzertes Kampfschiff.',
    category: 'combat',
    cost: {
      [RESOURCES.CLOUD_ORE]: 1500,
      [RESOURCES.AETHER_STEAM]: 800,
      [RESOURCES.COPPER_COG]: 1000,
      [RESOURCES.SKY_WOOD]: 600,
    },
    buildTime: 3600,
    capacity: 200,
    speed: 70,
    attack: 150,
    defense: 100,
    hp: 800,
    requirements: { airshipYardLevel: 5 },
  },

  [SHIPS.BATTLECRUISER]: {
    id: SHIPS.BATTLECRUISER,
    name: 'Schlachtkreuzer',
    description: 'Das mächtigste Kriegsschiff der Lüfte.',
    category: 'combat',
    cost: {
      [RESOURCES.CLOUD_ORE]: 5000,
      [RESOURCES.AETHER_STEAM]: 3000,
      [RESOURCES.COPPER_COG]: 4000,
      [RESOURCES.SKY_WOOD]: 2000,
    },
    buildTime: 10800,
    capacity: 500,
    speed: 50,
    attack: 400,
    defense: 200,
    hp: 2000,
    requirements: { airshipYardLevel: 7 },
  },

  // Special Ships
  [SHIPS.SETTLER_SHIP]: {
    id: SHIPS.SETTLER_SHIP,
    name: 'Siedlerschiff',
    description: 'Kolonisiert eine neue Himmelsinsel.',
    category: 'special',
    cost: {
      [RESOURCES.CLOUD_ORE]: 3000,
      [RESOURCES.AETHER_STEAM]: 2000,
      [RESOURCES.COPPER_COG]: 1500,
      [RESOURCES.SKY_WOOD]: 3000,
    },
    buildTime: 14400,
    capacity: 1000,
    speed: 40,
    attack: 0,
    defense: 50,
    hp: 1000,
    requirements: {
      airshipYardLevel: 10,
      research: { type: 'colonization', level: 1 },
    },
  },

  [SHIPS.SPY_STEAMER]: {
    id: SHIPS.SPY_STEAMER,
    name: 'Spionagedampfer',
    description: 'Späht feindliche Inseln aus.',
    category: 'special',
    cost: {
      [RESOURCES.CLOUD_ORE]: 500,
      [RESOURCES.AETHER_STEAM]: 800,
      [RESOURCES.COPPER_COG]: 600,
    },
    buildTime: 1800,
    capacity: 0,
    speed: 120,
    attack: 0,
    defense: 2,
    hp: 30,
    requirements: { airshipYardLevel: 3 },
  },

  [SHIPS.REPAIR_STEAMER]: {
    id: SHIPS.REPAIR_STEAMER,
    name: 'Reparaturdampfer',
    description: 'Repariert beschädigte Schiffe nach dem Kampf.',
    category: 'special',
    cost: {
      [RESOURCES.CLOUD_ORE]: 800,
      [RESOURCES.AETHER_STEAM]: 600,
      [RESOURCES.COPPER_COG]: 400,
      [RESOURCES.SKY_WOOD]: 500,
    },
    buildTime: 2700,
    capacity: 0,
    speed: 80,
    attack: 0,
    defense: 20,
    hp: 200,
    requirements: { airshipYardLevel: 5 },
  },
};

// =============================================================================
// ISLAND TYPES
// =============================================================================

export const ISLAND_TYPES = {
  STANDARD: 'standard',
  ORE_RICH: 'ore_rich',
  MISTY: 'misty',
  FORESTED: 'forested',
  FORGE: 'forge',
} as const;

export type IslandType = typeof ISLAND_TYPES[keyof typeof ISLAND_TYPES];

export const ISLAND_CONFIG: Record<IslandType, {
  id: IslandType;
  name: string;
  description: string;
  spawnChance: number;
  bonus: Partial<Record<ResourceType, number>>;
}> = {
  [ISLAND_TYPES.STANDARD]: {
    id: ISLAND_TYPES.STANDARD,
    name: 'Standardinsel',
    description: 'Eine gewöhnliche Himmelsinsel.',
    spawnChance: 0.60,
    bonus: {},
  },
  [ISLAND_TYPES.ORE_RICH]: {
    id: ISLAND_TYPES.ORE_RICH,
    name: 'Erzreiche Insel',
    description: 'Besonders viele Erzvorkommen.',
    spawnChance: 0.15,
    bonus: { [RESOURCES.CLOUD_ORE]: 0.25 },
  },
  [ISLAND_TYPES.MISTY]: {
    id: ISLAND_TYPES.MISTY,
    name: 'Nebelinsel',
    description: 'Umgeben von dichtem Äthernebel.',
    spawnChance: 0.10,
    bonus: { [RESOURCES.AETHER_STEAM]: 0.25 },
  },
  [ISLAND_TYPES.FORESTED]: {
    id: ISLAND_TYPES.FORESTED,
    name: 'Waldinsel',
    description: 'Dicht bewachsen mit Luftwurzelbäumen.',
    spawnChance: 0.10,
    bonus: { [RESOURCES.SKY_WOOD]: 0.25 },
  },
  [ISLAND_TYPES.FORGE]: {
    id: ISLAND_TYPES.FORGE,
    name: 'Schmiede-Insel',
    description: 'Natürliche Hitze begünstigt Metallverarbeitung.',
    spawnChance: 0.05,
    bonus: { [RESOURCES.COPPER_COG]: 0.25 },
  },
};

// =============================================================================
// UNIVERSE SETTINGS
// =============================================================================

export const UNIVERSE_SPEEDS = {
  SLOW: 'slow',
  NORMAL: 'normal',
  FAST: 'fast',
  BLITZ: 'blitz',
} as const;

export type UniverseSpeed = typeof UNIVERSE_SPEEDS[keyof typeof UNIVERSE_SPEEDS];

export const UNIVERSE_SPEED_CONFIG: Record<UniverseSpeed, {
  name: string;
  description: string;
  speedFactor: number;
  buildTimeFactor: number;
  productionFactor: number;
}> = {
  [UNIVERSE_SPEEDS.SLOW]: {
    name: 'Langsam',
    description: 'Für Gelegenheitsspieler',
    speedFactor: 0.5,
    buildTimeFactor: 2.0,
    productionFactor: 0.5,
  },
  [UNIVERSE_SPEEDS.NORMAL]: {
    name: 'Normal',
    description: 'Standard-Geschwindigkeit',
    speedFactor: 1.0,
    buildTimeFactor: 1.0,
    productionFactor: 1.0,
  },
  [UNIVERSE_SPEEDS.FAST]: {
    name: 'Schnell',
    description: 'Für aktive Spieler',
    speedFactor: 2.0,
    buildTimeFactor: 0.5,
    productionFactor: 2.0,
  },
  [UNIVERSE_SPEEDS.BLITZ]: {
    name: 'Blitz',
    description: 'Für Events und Turniere',
    speedFactor: 5.0,
    buildTimeFactor: 0.2,
    productionFactor: 5.0,
  },
};

// =============================================================================
// COMBAT FORMULAS
// =============================================================================

export const COMBAT_CONFIG = {
  // Damage formula: attack * (1 + researchBonus) * randomFactor
  randomFactorMin: 0.9,
  randomFactorMax: 1.1,

  // Effective damage = damage - (defense * defenseReduction)
  defenseReduction: 0.5,

  // Loot formula
  lootPercentage: 0.5,  // 50% of defender resources

  // Debris field
  debrisPercentage: 0.3,  // 30% of ship costs become debris
  debrisLifetimeHours: 24,
};

// =============================================================================
// MAP CONFIGURATION
// =============================================================================

export const MAP_CONFIG = {
  // Map size (X/Y coordinate system from 0 to MAP_SIZE)
  mapSize: 1000,

  // Number of archipelagos (island clusters)
  clusterCount: 15,

  // Islands per cluster
  islandsPerCluster: 40,
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Convert snake_case resource key to camelCase BuildingCost key
 */
function resourceKeyToCostKey(resourceKey: string): keyof BuildingCost | null {
  const mapping: Record<string, keyof BuildingCost> = {
    'cloud_ore': 'cloudOre',
    'aether_steam': 'aetherSteam',
    'copper_cog': 'copperCog',
    'sky_wood': 'skyWood',
  };
  return mapping[resourceKey] || null;
}

/**
 * Calculate building cost for a specific level
 */
export function calculateBuildingCost(
  building: BuildingConfig,
  level: number
): BuildingCost {
  const result: BuildingCost = {};
  const multiplier = Math.pow(building.costFactor, level - 1);

  for (const [resource, baseCost] of Object.entries(building.baseCost)) {
    if (baseCost !== undefined) {
      const costKey = resourceKeyToCostKey(resource);
      if (costKey) {
        result[costKey] = Math.floor(baseCost * multiplier);
      }
    }
  }

  return result;
}

/**
 * Calculate building time for a specific level (in seconds)
 */
export function calculateBuildingTime(
  building: BuildingConfig,
  level: number,
  workshopLevel: number = 0,
  universeSpeed: UniverseSpeed = UNIVERSE_SPEEDS.NORMAL
): number {
  const baseTime = building.baseTime * Math.pow(building.timeFactor, level - 1);
  const workshopBonus = Math.pow(1 - (BUILDING_CONFIG.workshop.effects?.buildSpeedBonus || 0), workshopLevel);
  const speedConfig = UNIVERSE_SPEED_CONFIG[universeSpeed];

  return Math.floor(baseTime * workshopBonus * speedConfig.buildTimeFactor);
}

/**
 * Calculate hourly production for a building at a specific level
 */
export function calculateProduction(
  building: BuildingConfig,
  level: number,
  islandBonus: number = 0,
  universeSpeed: UniverseSpeed = UNIVERSE_SPEEDS.NORMAL
): number {
  if (!building.production) return 0;

  const baseProduction = building.production.baseAmount *
    Math.pow(building.production.productionFactor, level - 1);
  const speedConfig = UNIVERSE_SPEED_CONFIG[universeSpeed];

  return Math.floor(baseProduction * (1 + islandBonus) * speedConfig.productionFactor);
}

/**
 * Calculate storage capacity based on warehouse level
 */
export function calculateStorageCapacity(warehouseLevel: number): number {
  return BASE_STORAGE_CAPACITY + (warehouseLevel * STORAGE_PER_LEVEL);
}

/**
 * Calculate flight time between two coordinates (X/Y system)
 *
 * @param x1 - Start X coordinate
 * @param y1 - Start Y coordinate
 * @param x2 - End X coordinate
 * @param y2 - End Y coordinate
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
  // Euclidean distance (Pythagorean theorem)
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distance = Math.sqrt(dx * dx + dy * dy);

  return Math.ceil(distance / shipSpeed);  // Minutes
}

/**
 * Determine island type based on random seed
 */
export function determineIslandType(seed: number): IslandType {
  const random = (seed * 9301 + 49297) % 233280 / 233280;
  let cumulative = 0;

  for (const config of Object.values(ISLAND_CONFIG)) {
    cumulative += config.spawnChance;
    if (random < cumulative) {
      return config.id;
    }
  }

  return ISLAND_TYPES.STANDARD;
}
