import { describe, it, expect } from 'vitest';
import {
  assessFoodSafety,
  toDateTimeLocalString,
  parseDateTimeLocal,
} from '../services/safetyService';

describe('Server Food Safety Assessment Engine', () => {
  const baseTime = new Date('2026-11-24T12:00:00Z').getTime();

  it('fresh input returns FRESH: cooked 30 minutes ago, 24h best-before, hot held, covered', () => {
    const res = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: new Date(baseTime - 30 * 60 * 1000).toISOString(),
      bestBefore: new Date(baseTime + 24 * 3600 * 1000).toISOString(),
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res.status).toBe('FRESH');
    expect(res.isBlockedUnsafe).toBe(false);
    expect(res.safeHoursRemaining).toBeGreaterThanOrEqual(5);
    expect(res.reasonCode).toBe('time_temp_ok');
  });

  it('5 hours at room temperature returns SPOILED', () => {
    const res = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'room_temp',
      packaging: 'covered',
      cookedAt: new Date(baseTime - 5 * 3600 * 1000).toISOString(),
      bestBefore: new Date(baseTime + 2 * 3600 * 1000).toISOString(),
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res.status).toBe('SPOILED');
    expect(res.reasonCode).toBe('exceeded_time_room_temp');
    expect(res.isBlockedUnsafe).toBe(true);
  });

  it('past best-before returns SPOILED', () => {
    const res = assessFoodSafety({
      foodType: 'curry',
      storageTemp: 'refrigerated',
      packaging: 'sealed',
      cookedAt: new Date(baseTime - 2 * 3600 * 1000).toISOString(),
      bestBefore: new Date(baseTime - 15 * 60 * 1000).toISOString(),
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res.status).toBe('SPOILED');
    expect(res.reasonCode).toBe('past_expiry');
    expect(res.isBlockedUnsafe).toBe(true);
  });

  it('missing fields return an incomplete state', () => {
    const res1 = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: '',
      bestBefore: new Date(baseTime + 4 * 3600 * 1000).toISOString(),
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res1.status).toBe('INCOMPLETE');
    expect(res1.isBlockedUnsafe).toBe(false);
    expect(res1.reasonCode).toBe('incomplete_input');

    const res2 = assessFoodSafety({});
    expect(res2.status).toBe('INCOMPLETE');
    expect(res2.isBlockedUnsafe).toBe(false);
  });

  it('a time zone shift does not change the result', () => {
    const cookedUtc = '2026-11-24T06:30:00.000Z';
    const cookedIst = '2026-11-24T12:00:00.000+05:30';
    const expiryUtc = '2026-11-24T16:30:00.000Z';
    const expiryIst = '2026-11-24T22:00:00.000+05:30';
    const currentUtc = '2026-11-24T07:30:00.000Z';

    const resUtc = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: cookedUtc,
      bestBefore: expiryUtc,
      currentTime: currentUtc,
    });

    const resIst = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: cookedIst,
      bestBefore: expiryIst,
      currentTime: currentUtc,
    });

    expect(resUtc.status).toBe('FRESH');
    expect(resIst.status).toBe('FRESH');
    expect(resUtc.safeHoursRemaining).toBe(resIst.safeHoursRemaining);
    expect(resUtc.reasonCode).toBe(resIst.reasonCode);
  });
});
