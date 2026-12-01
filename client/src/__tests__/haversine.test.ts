import { describe, it, expect } from 'vitest';
import { haversineDistance } from '../utils/haversine';

describe('Haversine Distance Fallback', () => {
  it('calculates distance between Madurai Meenakshi Temple and Mattuthavani Bus Stand', () => {
    // Meenakshi Temple: 9.9195, 78.1193
    // Mattuthavani: 9.9442, 78.1623
    const dist = haversineDistance(9.9195, 78.1193, 9.9442, 78.1623);
    expect(dist).toBeGreaterThan(4.5);
    expect(dist).toBeLessThan(6.5);
  });

  it('returns 0 for identical coordinates', () => {
    const dist = haversineDistance(9.9252, 78.1198, 9.9252, 78.1198);
    expect(dist).toBe(0);
  });
});
