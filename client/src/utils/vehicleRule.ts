export interface VehicleRecommendation {
  type?: 'bike' | 'auto' | 'van';
  labelKey?: string;
  splitRequired?: boolean;
}

/**
 * Returns vehicle recommendation based on food weight.
 * - Up to 10 kg: Bike
 * - Above 10 kg up to 100 kg: Auto
 * - Above 100 kg up to 500 kg: Big van
 * - Above 500 kg: ask donor to split into multiple listings
 */
export function getVehicleRecommendation(weightKg: number): VehicleRecommendation {
  if (weightKg <= 10) {
    return { type: 'bike', labelKey: 'listing.vehicleBike' };
  }
  if (weightKg <= 100) {
    return { type: 'auto', labelKey: 'listing.vehicleAuto' };
  }
  if (weightKg <= 500) {
    return { type: 'van', labelKey: 'listing.vehicleVan' };
  }
  return { splitRequired: true, labelKey: 'listing.vehicleSplit' };
}

/**
 * Estimates fuel cost from distance and per-km rate.
 */
export function estimateFuelCost(distanceKm: number, costPerKm = 12): number {
  return Math.round(distanceKm * costPerKm);
}
