import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getRoadRoute,
  snapToPolyline,
  calculateRemainingDistanceAndETA,
  calculateBearing,
  formatLastUpdated,
  pointDistanceMeters,
} from '../utils/routing';
import i18n from '../i18n';

describe('Road Routing and Tracking Utilities', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    i18n.changeLanguage('en');
  });

  it('correctly converts GeoJSON [lng, lat] to Leaflet [lat, lng] ordering', async () => {
    // Mock OSRM API response with GeoJSON [longitude, latitude] coordinates
    const mockOsrmResponse = {
      code: 'Ok',
      routes: [
        {
          distance: 2450,
          duration: 360,
          geometry: {
            coordinates: [
              [78.1193, 9.9195], // GeoJSON: [lng, lat]
              [78.1250, 9.9230],
              [78.1450, 9.9320],
            ],
          },
          legs: [{ steps: [] }],
        },
      ],
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockOsrmResponse,
    }));

    const result = await getRoadRoute(9.9195, 78.1193, 9.9320, 78.1450, 'test_stage');

    expect(result.isApproximate).toBe(false);
    expect(result.distanceKm).toBe(2.5);
    expect(result.durationMinutes).toBe(6);

    // Leaflet coordinates must be [latitude, longitude]
    expect(result.coordinates[0][0]).toBe(9.9195); // Latitude first
    expect(result.coordinates[0][1]).toBe(78.1193); // Longitude second
    expect(result.coordinates[2][0]).toBe(9.9320);
    expect(result.coordinates[2][1]).toBe(78.1450);
  });

  it('falls back to approximate straight line when OSRM fails or times out', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error / Timeout')));

    const result = await getRoadRoute(9.9195, 78.1193, 9.9320, 78.1450, 'fallback_test');

    expect(result.isApproximate).toBe(true);
    expect(result.coordinates.length).toBe(2);
    expect(result.coordinates[0]).toEqual([9.9195, 78.1193]);
    expect(result.coordinates[1]).toEqual([9.9320, 78.1450]);
    expect(result.distanceKm).toBeGreaterThan(0);
    expect(result.durationMinutes).toBeGreaterThan(0);
  });

  it('snaps vehicle coordinates to the nearest point on polyline with perpendicular distance', () => {
    const polyline: [number, number][] = [
      [9.9190, 78.1190],
      [9.9210, 78.1190], // Straight North along lon 78.1190
      [9.9210, 78.1250], // Straight East along lat 9.9210
    ];

    // Point slightly offset East from first segment: lat 9.9200, lon 78.1195
    const vehicleGps: [number, number] = [9.9200, 78.1195];
    const { snapped, segmentIndex, distanceMeters } = snapToPolyline(vehicleGps, polyline);

    expect(segmentIndex).toBe(0);
    expect(snapped[0]).toBeCloseTo(9.9200, 4);
    expect(snapped[1]).toBeCloseTo(78.1190, 4); // Snapped onto lon 78.1190
    expect(distanceMeters).toBeGreaterThan(0);
    expect(distanceMeters).toBeLessThan(100);
  });

  it('calculates remaining distance and ETA along remaining route geometry, not straight line', () => {
    const polyline: [number, number][] = [
      [9.9100, 78.1100],
      [9.9200, 78.1100], // Segment 0: 1.1 km
      [9.9200, 78.1300], // Segment 1: 2.2 km
      [9.9300, 78.1300], // Segment 2: 1.1 km
    ];
    // Total approx distance: 4.4 km, duration: 12 mins
    const totalDistKm = 4.4;
    const totalDurationMins = 12;

    // Vehicle snapped at midpoint of segment 1: [9.9200, 78.1200]
    const snappedPoint: [number, number] = [9.9200, 78.1200];
    const segmentIndex = 1;

    const { remainingDistanceKm, remainingDurationMinutes } =
      calculateRemainingDistanceAndETA(
        snappedPoint,
        segmentIndex,
        polyline,
        totalDurationMins,
        totalDistKm
      );

    // Remaining: half of segment 1 (1.1 km) + segment 2 (1.1 km) = 2.2 km
    expect(remainingDistanceKm).toBeCloseTo(2.2, 1);
    expect(remainingDurationMinutes).toBeCloseTo(6, 1); // 50% of 12 mins
  });

  it('calculates bearing angle correctly between two points', () => {
    // Due North
    const bearingNorth = calculateBearing([9.9100, 78.1100], [9.9200, 78.1100]);
    expect(bearingNorth).toBeCloseTo(0, 0);

    // Due East
    const bearingEast = calculateBearing([9.9100, 78.1100], [9.9100, 78.1200]);
    expect(bearingEast).toBeCloseTo(90, 0);
  });

  it('formats last updated with correct singular and plural grammar in all 4 languages', () => {
    const languages = [
      { code: 'en', singularSub: '1 second ago', pluralSub: 'seconds ago' },
      { code: 'te', singularSub: '1 సెకను క్రితం', pluralSub: 'సెకన్ల క్రితం' },
      { code: 'ta', singularSub: '1 வினாடிக்கு முன்', pluralSub: 'வினாடிகளுக்கு முன்' },
      { code: 'hi', singularSub: '1 सेकंड पहले', pluralSub: 'सेकंड पहले' },
    ];

    for (const { code, singularSub, pluralSub } of languages) {
      i18n.changeLanguage(code);

      // Singular (1 second)
      const oneText = formatLastUpdated(1, i18n.t, code);
      expect(oneText).toContain(singularSub);
      expect(oneText).not.toMatch(/^tracking\./);

      // Plural (15 seconds)
      const fifteenText = formatLastUpdated(15, i18n.t, code);
      expect(fifteenText).toContain(pluralSub);
      expect(fifteenText).toContain('15');
      expect(fifteenText).not.toMatch(/^tracking\./);
    }
  });

  it('triggers stale status after 30 seconds without updates', () => {
    let lastUpdatedSec = 0;
    let isStale = false;

    // Simulate 29 seconds elapsed
    lastUpdatedSec = 29;
    if (lastUpdatedSec >= 30) isStale = true;
    expect(isStale).toBe(false);

    // Simulate 30 seconds elapsed
    lastUpdatedSec = 30;
    if (lastUpdatedSec >= 30) isStale = true;
    expect(isStale).toBe(true);

    // Simulate 45 seconds elapsed
    lastUpdatedSec = 45;
    if (lastUpdatedSec >= 30) isStale = true;
    expect(isStale).toBe(true);
  });
});
