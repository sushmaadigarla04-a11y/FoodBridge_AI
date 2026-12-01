export interface VehicleRecommendation {
  type?: 'bike' | 'auto' | 'van';
  message?: string;
  splitRequired?: boolean;
}

/**
 * Returns a vehicle recommendation based on donation weight.
 *
 *   <= 10 kg  : Bike
 *   > 10-100  : Auto
 *   > 100-500 : Big van
 *   > 500     : Split required
 */
export function getVehicleRecommendation(weightKg: number): VehicleRecommendation {
  if (weightKg <= 10) {
    return { type: 'bike', message: 'VEHICLE_BIKE' };
  }

  if (weightKg <= 100) {
    return { type: 'auto', message: 'VEHICLE_AUTO' };
  }

  if (weightKg <= 500) {
    return { type: 'van', message: 'VEHICLE_VAN' };
  }

  return { splitRequired: true, message: 'VEHICLE_SPLIT_REQUIRED' };
}

/**
 * Calculates estimated fuel cost based on km distance.
 */
export function estimateFuelCost(distanceKm: number, costPerKm = 12): number {
  return Math.round(distanceKm * costPerKm);
}
