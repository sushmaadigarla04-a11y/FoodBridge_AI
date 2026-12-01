import { haversineDistance } from './haversine';

export interface RouteResult {
  coordinates: [number, number][]; // Leaflet [lat, lng]
  distanceKm: number;
  durationMinutes: number;
  steps: string[];
  isApproximate: boolean;
}

const OSRM_TIMEOUT_MS = 6000;
const OSRM_BASE_URL = 'https://router.project-osrm.org';

// In-memory cache for road routes keyed by `${startLat},${startLng}_${endLat},${endLng}_${stage}`
const routeCache = new Map<string, RouteResult>();

/**
 * Fetch real road route from OSRM driving profile.
 * Converts GeoJSON [lng, lat] coordinates to Leaflet [lat, lng].
 * Falls back to Haversine straight line (isApproximate: true) if request fails or times out after 6 seconds.
 */
export async function getRoadRoute(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  stage: string = 'default'
): Promise<RouteResult> {
  const cacheKey = `${startLat.toFixed(4)},${startLng.toFixed(4)}_${endLat.toFixed(4)},${endLng.toFixed(4)}_${stage}`;
  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!;
  }

  const url = `${OSRM_BASE_URL}/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&steps=true`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`OSRM HTTP error ${res.status}`);

    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No route returned by OSRM');
    }

    const route = data.routes[0];
    const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
    const durationMinutes = Math.max(1, Math.round(route.duration / 60));

    // Convert GeoJSON [longitude, latitude] to Leaflet [latitude, longitude]
    const coordinates: [number, number][] = route.geometry.coordinates.map(
      (coord: [number, number]) => [coord[1], coord[0]]
    );

    const steps: string[] = [];
    if (route.legs && route.legs[0] && route.legs[0].steps) {
      for (const step of route.legs[0].steps) {
        if (step.maneuver && step.name) {
          steps.push(`${step.maneuver.type} onto ${step.name}`);
        }
      }
    }

    const result: RouteResult = {
      coordinates,
      distanceKm,
      durationMinutes,
      steps,
      isApproximate: false,
    };

    routeCache.set(cacheKey, result);
    return result;
  } catch {
    clearTimeout(timeoutId);

    // Haversine fallback labelled "Approximate"
    const distanceKm = Math.round(haversineDistance(startLat, startLng, endLat, endLng) * 10) / 10;
    // Estimate city driving speed at ~25 km/h
    const durationMinutes = Math.max(3, Math.round((distanceKm / 25) * 60));

    const result: RouteResult = {
      coordinates: [
        [startLat, startLng],
        [endLat, endLng],
      ],
      distanceKm,
      durationMinutes,
      steps: ['Direct route (Approximate)'],
      isApproximate: true,
    };

    routeCache.set(cacheKey, result);
    return result;
  }
}

/**
 * Calculates distance in meters between two lat/lng points using equirectangular projection.
 */
export function pointDistanceMeters(p1: [number, number], p2: [number, number]): number {
  const [lat1, lon1] = p1;
  const [lat2, lon2] = p2;
  const rad = Math.PI / 180;
  const x = (lon2 - lon1) * rad * Math.cos(((lat1 + lat2) / 2) * rad) * 6371000;
  const y = (lat2 - lat1) * rad * 6371000;
  return Math.sqrt(x * x + y * y);
}

/**
 * Snaps a point to the closest line segment on the polyline.
 * Returns the snapped [lat, lng], the index of the segment, and the perpendicular distance in meters.
 */
export function snapToPolyline(
  point: [number, number],
  polyline: [number, number][]
): { snapped: [number, number]; segmentIndex: number; distanceMeters: number } {
  if (!polyline || polyline.length === 0) {
    return { snapped: point, segmentIndex: 0, distanceMeters: 0 };
  }
  if (polyline.length === 1) {
    return {
      snapped: polyline[0],
      segmentIndex: 0,
      distanceMeters: pointDistanceMeters(point, polyline[0]),
    };
  }

  let minDistance = Infinity;
  let bestSnapped: [number, number] = polyline[0];
  let bestSegment = 0;

  const [pLat, pLon] = point;
  const rad = Math.PI / 180;

  for (let i = 0; i < polyline.length - 1; i++) {
    const [lat1, lon1] = polyline[i];
    const [lat2, lon2] = polyline[i + 1];

    const meanLat = ((lat1 + lat2) / 2) * rad;
    const cosMean = Math.cos(meanLat);

    const x1 = 0;
    const y1 = 0;
    const x2 = (lon2 - lon1) * rad * cosMean * 6371000;
    const y2 = (lat2 - lat1) * rad * 6371000;

    const px = (pLon - lon1) * rad * cosMean * 6371000;
    const py = (pLat - lat1) * rad * 6371000;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const segLenSq = dx * dx + dy * dy;

    let t = 0;
    if (segLenSq > 0) {
      t = Math.max(0, Math.min(1, (px * dx + py * dy) / segLenSq));
    }

    const projX = t * dx;
    const projY = t * dy;

    const distSq = (px - projX) * (px - projX) + (py - projY) * (py - projY);
    const dist = Math.sqrt(distSq);

    if (dist < minDistance) {
      minDistance = dist;
      bestSegment = i;

      // Project back to lat/lon
      const snappedLat = lat1 + (projY / 6371000) / rad;
      const snappedLon = lon1 + (projX / (6371000 * Math.cos(((lat1 + snappedLat) / 2) * rad))) / rad;
      bestSnapped = [snappedLat, snappedLon];
    }
  }

  return {
    snapped: bestSnapped,
    segmentIndex: bestSegment,
    distanceMeters: Math.round(minDistance),
  };
}

/**
 * Calculates remaining distance along the route geometry from the snapped point to the destination.
 * Also computes remaining duration in minutes scaled proportionally.
 */
export function calculateRemainingDistanceAndETA(
  snappedPoint: [number, number],
  segmentIndex: number,
  polyline: [number, number][],
  totalDurationMinutes: number,
  totalDistanceKm: number
): { remainingDistanceKm: number; remainingDurationMinutes: number } {
  if (!polyline || polyline.length <= 1) {
    return { remainingDistanceKm: 0, remainingDurationMinutes: 0 };
  }

  // Distance from snapped point to the end of the current segment
  const nextVertex = polyline[segmentIndex + 1] || polyline[polyline.length - 1];
  let remainingMeters = pointDistanceMeters(snappedPoint, nextVertex);

  // Sum distances of all subsequent segments
  for (let i = segmentIndex + 1; i < polyline.length - 1; i++) {
    remainingMeters += pointDistanceMeters(polyline[i], polyline[i + 1]);
  }

  const remainingDistanceKm = Math.round((remainingMeters / 1000) * 10) / 10;

  // Scale ETA duration based on remaining distance ratio
  let remainingDurationMinutes = Math.max(1, Math.round(totalDurationMinutes));
  if (totalDistanceKm > 0) {
    const ratio = Math.min(1, Math.max(0, remainingDistanceKm / totalDistanceKm));
    remainingDurationMinutes = Math.max(1, Math.round(totalDurationMinutes * ratio));
  }

  return {
    remainingDistanceKm,
    remainingDurationMinutes,
  };
}

/**
 * Calculates bearing angle in degrees (0 - 360) from point 1 to point 2.
 */
export function calculateBearing(p1: [number, number], p2: [number, number]): number {
  const [lat1, lon1] = p1;
  const [lat2, lon2] = p2;
  const rad = Math.PI / 180;
  const phi1 = lat1 * rad;
  const phi2 = lat2 * rad;
  const deltaLambda = (lon2 - lon1) * rad;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x);
  return (theta * (180 / Math.PI) + 360) % 360;
}

/**
 * Formats "Last updated N seconds ago" with proper singular/plural grammar across en, te, ta, and hi.
 */
export function formatLastUpdated(
  seconds: number,
  t: (key: string, opts?: any) => string,
  lang: string
): string {
  const safeSec = Math.max(0, Math.floor(seconds));
  if (safeSec === 1) {
    return t('tracking.lastUpdated_one', { count: 1 });
  }
  return t('tracking.lastUpdated_other', { count: safeSec });
}
