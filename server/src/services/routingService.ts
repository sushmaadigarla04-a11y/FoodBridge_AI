import { haversineDistance } from '../utils/haversine';

export interface RouteResult {
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][]; // [lat, lng]
  steps: string[];
  isApproximate: boolean;
}

const OSRM_TIMEOUT_MS = 6000;
const OSRM_BASE_URL = process.env.OSRM_BASE_URL || 'https://router.project-osrm.org';

/**
 * Fetches real road route from OSRM driving profile.
 * Falls back to Haversine distance with 30 km/h average city speed if timed out or failed.
 */
export async function getRoadRoute(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number
): Promise<RouteResult> {
  const url = `${OSRM_BASE_URL}/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&steps=true`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);

    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No route found in OSRM');
    }

    const route = data.routes[0];
    const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
    const durationMinutes = Math.round(route.duration / 60);

    const coordinates: [number, number][] = route.geometry.coordinates.map(
      (coord: [number, number]) => [coord[1], coord[0]] // Convert [lng, lat] -> [lat, lng]
    );

    const steps: string[] = [];
    if (route.legs && route.legs[0] && route.legs[0].steps) {
      for (const step of route.legs[0].steps) {
        if (step.maneuver && step.name) {
          steps.push(`${step.maneuver.type} onto ${step.name}`);
        }
      }
    }

    return {
      distanceKm,
      durationMinutes,
      coordinates,
      steps,
      isApproximate: false,
    };
  } catch {
    clearTimeout(timeoutId);

    // Haversine fallback labelled "Approximate"
    const distanceKm = haversineDistance(startLat, startLng, endLat, endLng);
    // Estimate city driving speed at ~25 km/h
    const durationMinutes = Math.max(5, Math.round((distanceKm / 25) * 60));

    return {
      distanceKm,
      durationMinutes,
      coordinates: [
        [startLat, startLng],
        [endLat, endLng],
      ],
      steps: ['Direct route (Approximate)'],
      isApproximate: true,
    };
  }
}

export interface DriverCandidate {
  driverId: string;
  driverName: string;
  vehicleType: string;
  vehicleCapacityKg: number;
  lat: number;
  lng: number;
}

export interface RankedDriver {
  driverId: string;
  driverName: string;
  distanceKm: number;
  durationMinutes: number;
  isApproximate: boolean;
}

/**
 * Ranks online drivers whose vehicle fits the weight requirement.
 * Prefilters by haversine, then uses OSRM table API for real road distance and ETA.
 */
export async function rankDriversForPickup(
  pickupLat: number,
  pickupLng: number,
  requiredWeightKg: number,
  candidates: DriverCandidate[]
): Promise<RankedDriver[]> {
  // Filter by vehicle capacity
  const eligible = candidates.filter((c) => c.vehicleCapacityKg >= requiredWeightKg);
  if (eligible.length === 0) return [];

  // Compute haversine distances
  const withHaversine = eligible.map((c) => ({
    ...c,
    haversineDist: haversineDistance(c.lat, c.lng, pickupLat, pickupLng),
  }));

  // Sort by haversine first to limit table size to top 10
  withHaversine.sort((a, b) => a.haversineDist - b.haversineDist);
  const topCandidates = withHaversine.slice(0, 10);

  // Attempt OSRM Table API
  try {
    // Format: /table/v1/driving/source1_lng,source1_lat;...;dest_lng,dest_lat?sources=0;1;...&destinations=N
    const coordsStr = [
      ...topCandidates.map((c) => `${c.lng},${c.lat}`),
      `${pickupLng},${pickupLat}`,
    ].join(';');

    const sourcesIndices = topCandidates.map((_, i) => i).join(';');
    const destIndex = topCandidates.length;

    const tableUrl = `${OSRM_BASE_URL}/table/v1/driving/${coordsStr}?sources=${sourcesIndices}&destinations=${destIndex}&annotations=duration,distance`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

    const res = await fetch(tableUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (data.code === 'Ok' && data.distances && data.durations) {
        const ranked: RankedDriver[] = topCandidates.map((c, i) => {
          const distM = data.distances[i][0];
          const durS = data.durations[i][0];
          const distKm = Math.round((distM / 1000) * 10) / 10;
          const durMin = Math.round(durS / 60);
          return {
            driverId: c.driverId,
            driverName: c.driverName,
            distanceKm: distKm,
            durationMinutes: durMin,
            isApproximate: false,
          };
        });

        ranked.sort((a, b) => a.distanceKm - b.distanceKm);
        return ranked;
      }
    }
  } catch {
    // Fall back to Haversine rankings
  }

  // Fallback to haversine rankings
  return topCandidates.map((c) => ({
    driverId: c.driverId,
    driverName: c.driverName,
    distanceKm: c.haversineDist,
    durationMinutes: Math.max(5, Math.round((c.haversineDist / 25) * 60)),
    isApproximate: true,
  }));
}

/**
 * Orders multiple stops by shortest total route (nearest-stop heuristic).
 */
export function orderStopsNearest(
  startLat: number,
  startLng: number,
  stops: { id: string; lat: number; lng: number }[]
): { id: string; lat: number; lng: number }[] {
  const ordered: { id: string; lat: number; lng: number }[] = [];
  const remaining = [...stops];
  let curLat = startLat;
  let curLng = startLng;

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = haversineDistance(curLat, curLng, remaining[0].lat, remaining[0].lng);

    for (let i = 1; i < remaining.length; i++) {
      const d = haversineDistance(curLat, curLng, remaining[i].lat, remaining[i].lng);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    const nextStop = remaining.splice(nearestIdx, 1)[0];
    ordered.push(nextStop);
    curLat = nextStop.lat;
    curLng = nextStop.lng;
  }

  return ordered;
}
