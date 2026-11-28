import rawBikeCatalog from '../data/bikes.json';

export interface BikePreset {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  variant?: string;
  year: number;
  tankCapacity: number;
  reserveCapacity?: number;
  expectedMileage: number;
  notes?: string;
}

export const BIKE_CATALOG: BikePreset[] = rawBikeCatalog as BikePreset[];

export function findBikePresetById(id: string): BikePreset | undefined {
  return BIKE_CATALOG.find((bike) => bike.id === id);
}

export function filterBikePresets(query: string): BikePreset[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return BIKE_CATALOG;

  return BIKE_CATALOG.filter((bike) => {
    const haystack = `${bike.name} ${bike.manufacturer} ${bike.model} ${bike.variant ?? ''}`.toLowerCase();
    return haystack.includes(normalized);
  });
}
