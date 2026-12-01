import { describe, it, expect } from 'vitest';
import {
  assessFoodSafety,
  toDateTimeLocalString,
  parseDateTimeLocal,
} from '../utils/safetyService';

describe('Food Safety Assessment Engine', () => {
  const baseTime = new Date('2026-11-24T12:00:00Z').getTime();

  it('fresh input returns FRESH: cooked 30 minutes ago, 24h best-before, hot held, covered', () => {
    const res = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: new Date(baseTime - 30 * 60 * 1000).toISOString(), // 30 min ago
      bestBefore: new Date(baseTime + 24 * 3600 * 1000).toISOString(), // 24 hr future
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
      cookedAt: new Date(baseTime - 5 * 3600 * 1000).toISOString(), // 5 hrs ago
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
      bestBefore: new Date(baseTime - 15 * 60 * 1000).toISOString(), // 15 mins ago
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res.status).toBe('SPOILED');
    expect(res.reasonCode).toBe('past_expiry');
    expect(res.isBlockedUnsafe).toBe(true);
  });

  it('missing fields return an incomplete state', () => {
    // Missing cookedAt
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

    // Missing bestBefore
    const res2 = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: new Date(baseTime - 30 * 60 * 1000).toISOString(),
      bestBefore: '',
      currentTime: new Date(baseTime).toISOString(),
    });
    expect(res2.status).toBe('INCOMPLETE');
    expect(res2.isBlockedUnsafe).toBe(false);
    expect(res2.reasonCode).toBe('incomplete_input');

    // Completely empty
    const res3 = assessFoodSafety({});
    expect(res3.status).toBe('INCOMPLETE');
    expect(res3.isBlockedUnsafe).toBe(false);
  });

  it('a time zone shift does not change the result', () => {
    // Same physical instant represented in UTC vs IST (+05:30) vs EST (-05:00)
    const cookedUtc = '2026-11-24T06:30:00.000Z';
    const cookedIst = '2026-11-24T12:00:00.000+05:30';
    const cookedEst = '2026-11-24T01:30:00.000-05:00';

    const expiryUtc = '2026-11-24T16:30:00.000Z';
    const expiryIst = '2026-11-24T22:00:00.000+05:30';

    const currentUtc = '2026-11-24T07:30:00.000Z'; // 1 hour after cooking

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

    const resEst = assessFoodSafety({
      foodType: 'cooked_rice',
      storageTemp: 'hot_held',
      packaging: 'covered',
      cookedAt: cookedEst,
      bestBefore: expiryUtc,
      currentTime: currentUtc,
    });

    expect(resUtc.status).toBe('FRESH');
    expect(resIst.status).toBe('FRESH');
    expect(resEst.status).toBe('FRESH');

    expect(resUtc.safeHoursRemaining).toBe(resIst.safeHoursRemaining);
    expect(resIst.safeHoursRemaining).toBe(resEst.safeHoursRemaining);
    expect(resUtc.reasonCode).toBe(resIst.reasonCode);
  });

  it('toDateTimeLocalString and parseDateTimeLocal round-trip correctly', () => {
    const d = new Date(2026, 10, 24, 14, 45, 0, 0); // local Nov 24, 2026 14:45
    const localStr = toDateTimeLocalString(d);
    expect(localStr).toBe('2026-11-24T14:45');

    const parsed = parseDateTimeLocal(localStr);
    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(10);
    expect(parsed?.getDate()).toBe(24);
    expect(parsed?.getHours()).toBe(14);
    expect(parsed?.getMinutes()).toBe(45);
  });
});
