export interface ResourceState {
  wood: number;
  clay: number;
  iron: number;
}

export interface ProductionRates {
  wood: number;
  clay: number;
  iron: number;
}

export interface ResourceCalculationInput {
  storedResources: ResourceState;
  lastUpdate: number;
  currentProduction: ProductionRates;
  storageCapacity: number;
  now: number;
}

const MS_PER_HOUR = 3_600_000;

const clampToStorage = (value: number, capacity: number): number =>
  Math.min(capacity, Math.max(0, value));

export const calculateCurrentResources = ({
  storedResources,
  lastUpdate,
  currentProduction,
  storageCapacity,
  now,
}: ResourceCalculationInput): ResourceState => {
  const elapsedMilliseconds = Math.max(0, now - lastUpdate);
  const productionMultiplier = elapsedMilliseconds / MS_PER_HOUR;

  const wood = storedResources.wood + currentProduction.wood * productionMultiplier;
  const clay = storedResources.clay + currentProduction.clay * productionMultiplier;
  const iron = storedResources.iron + currentProduction.iron * productionMultiplier;

  return {
    wood: clampToStorage(wood, storageCapacity),
    clay: clampToStorage(clay, storageCapacity),
    iron: clampToStorage(iron, storageCapacity),
  };
};
