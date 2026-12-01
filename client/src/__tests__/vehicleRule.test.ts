import { describe, it, expect } from 'vitest';
import { getVehicleRecommendation, estimateFuelCost } from '../utils/vehicleRule';

describe('Vehicle Recommendation by Weight', () => {
  it('recommends Bike for weight up to 10 kg', () => {
    expect(getVehicleRecommendation(1).type).toBe('bike');
    expect(getVehicleRecommendation(5).type).toBe('bike');
    expect(getVehicleRecommendation(10).type).toBe('bike');
  });

  it('recommends Auto for weight above 10 kg up to 100 kg', () => {
    expect(getVehicleRecommendation(10.1).type).toBe('auto');
    expect(getVehicleRecommendation(50).type).toBe('auto');
    expect(getVehicleRecommendation(100).type).toBe('auto');
  });

  it('recommends Big van for weight above 100 kg up to 500 kg', () => {
    expect(getVehicleRecommendation(100.1).type).toBe('van');
    expect(getVehicleRecommendation(250).type).toBe('van');
    expect(getVehicleRecommendation(500).type).toBe('van');
  });

  it('requires splitting into multiple listings for weight above 500 kg', () => {
    const res = getVehicleRecommendation(500.1);
    expect(res.splitRequired).toBe(true);
    expect(res.type).toBeUndefined();

    const resLarge = getVehicleRecommendation(1000);
    expect(resLarge.splitRequired).toBe(true);
  });

  it('calculates estimated fuel cost accurately', () => {
    expect(estimateFuelCost(10, 12)).toBe(120);
    expect(estimateFuelCost(5.5, 10)).toBe(55);
  });
});
