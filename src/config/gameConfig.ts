export type ResourceType = 'wood' | 'clay' | 'iron';

export interface BuildingCost {
  wood: number;
  clay: number;
  iron: number;
}

export interface BuildingConfig {
  key: BuildingType;
  displayName: string;
  baseCost: BuildingCost;
  buildTimeSeconds: number;
  costGrowthFactor: number;
}

export type BuildingType = 'main_building' | 'lumberjack' | 'warehouse';

export const buildingConfigs: Record<BuildingType, BuildingConfig> = {
  main_building: {
    key: 'main_building',
    displayName: 'Hauptgebäude',
    baseCost: { wood: 210, clay: 210, iron: 150 },
    buildTimeSeconds: 480,
    costGrowthFactor: 1.26,
  },
  lumberjack: {
    key: 'lumberjack',
    displayName: 'Holzfäller',
    baseCost: { wood: 50, clay: 60, iron: 40 },
    buildTimeSeconds: 300,
    costGrowthFactor: 1.25,
  },
  warehouse: {
    key: 'warehouse',
    displayName: 'Speicher',
    baseCost: { wood: 60, clay: 50, iron: 40 },
    buildTimeSeconds: 240,
    costGrowthFactor: 1.28,
  },
};
