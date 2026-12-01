import { describe, it, expect } from 'vitest';
import { getVehicleRecommendation } from '../utils/vehicleRule';

describe('Server Vehicle Recommendation Pure Function', () => {
  it('recommends Bike for weight up to 10 kg', () => {
    expect(getVehicleRecommendation(0).type).toBe('bike');
    expect(getVehicleRecommendation(10).type).toBe('bike');
  });

  it('recommends Auto for weight > 10 kg up to 100 kg', () => {
    expect(getVehicleRecommendation(10.5).type).toBe('auto');
    expect(getVehicleRecommendation(100).type).toBe('auto');
  });

  it('recommends Van for weight > 100 kg up to 500 kg', () => {
    expect(getVehicleRecommendation(100.5).type).toBe('van');
    expect(getVehicleRecommendation(500).type).toBe('van');
  });

  it('flags splitRequired for weight above 500 kg', () => {
    const res = getVehicleRecommendation(501);
    expect(res.splitRequired).toBe(true);
  });
});
