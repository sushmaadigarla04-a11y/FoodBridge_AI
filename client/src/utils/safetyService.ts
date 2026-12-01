export type FoodSafetyStatus = 'FRESH' | 'NEAR_EXPIRY' | 'SPOILED' | 'INCOMPLETE';

export interface FoodSafetyInput {
  foodType: string;
  storageTemp: 'hot_held' | 'room_temp' | 'refrigerated';
  packaging: 'sealed' | 'covered' | 'open';
  cookedAt: string | Date;
  bestBefore: string | Date;
  currentTime?: string | Date;
}

export interface FoodSafetyAssessment {
  status: FoodSafetyStatus;
  safeHoursRemaining: number;
  confidence: number;
  reasonCode: string;
  disclaimer: string;
  isBlockedUnsafe: boolean;
}

export const DISCLAIMER_TEXT =
  'Advisory estimate based on time, temperature and food type. It does not replace inspection.';

/**
 * Format a Date object into local "YYYY-MM-DDTHH:mm" suitable for HTML datetime-local input.
 * Preserves the user's local timezone rather than stripping to UTC.
 */
export function toDateTimeLocalString(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

/**
 * Parse an HTML datetime-local value ("YYYY-MM-DDTHH:mm") into a real Date object
 * in the user's local timezone. Returns null on invalid or empty input.
 */
export function parseDateTimeLocal(val?: string | null): Date | null {
  if (!val || typeof val !== 'string') return null;
  const parts = val.trim().split('T');
  if (parts.length !== 2) return null;
  const [dPart, tPart] = parts;
  const dParts = dPart.split('-').map(Number);
  const tParts = tPart.split(':').map(Number);
  if (dParts.length !== 3 || tParts.length < 2) return null;
  const [year, month, day] = dParts;
  const [hours, minutes] = tParts;
  if (isNaN(year) || isNaN(month) || isNaN(day) || isNaN(hours) || isNaN(minutes)) {
    return null;
  }
  const date = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (isNaN(date.getTime())) return null;
  return date;
}

/**
 * Deterministic rules-based Food Safety Assessment Engine.
 * Hard rules override any heuristic/model predictions.
 * Never defaults to FRESH if input is invalid or ambiguous.
 */
export function assessFoodSafety(input: Partial<FoodSafetyInput>): FoodSafetyAssessment {
  // Guard against missing or empty fields: return INCOMPLETE rather than blocking as SPOILED
  if (
    !input.cookedAt ||
    !input.bestBefore ||
    !input.storageTemp ||
    !input.foodType ||
    !input.packaging
  ) {
    return {
      status: 'INCOMPLETE',
      safeHoursRemaining: 0,
      confidence: 1.0,
      reasonCode: 'incomplete_input',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: false,
    };
  }

  const cookedDate = typeof input.cookedAt === 'string' ? new Date(input.cookedAt) : input.cookedAt;
  const expiryDate = typeof input.bestBefore === 'string' ? new Date(input.bestBefore) : input.bestBefore;
  const nowDate = input.currentTime
    ? (typeof input.currentTime === 'string' ? new Date(input.currentTime) : input.currentTime)
    : new Date();

  const cookedTime = cookedDate.getTime();
  const expiryTime = expiryDate.getTime();
  const now = nowDate.getTime();

  if (isNaN(cookedTime) || isNaN(expiryTime) || isNaN(now)) {
    return {
      status: 'INCOMPLETE',
      safeHoursRemaining: 0,
      confidence: 1.0,
      reasonCode: 'incomplete_input',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: false,
    };
  }

  const elapsedHours = (now - cookedTime) / (1000 * 60 * 60);
  const hoursUntilExpiry = (expiryTime - now) / (1000 * 60 * 60);

  // Hard Rule 1: Past best-before time
  if (now >= expiryTime || hoursUntilExpiry <= 0) {
    return {
      status: 'SPOILED',
      safeHoursRemaining: 0,
      confidence: 1.0,
      reasonCode: 'past_expiry',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: true,
    };
  }

  // Hard Rule 2: Cooked food over 4 hours at room temperature
  const isCookedFood = ['cooked_rice', 'curry', 'bread_bakery', 'dairy', 'sweets', 'snacks'].includes(
    input.foodType
  );
  if (input.storageTemp === 'room_temp' && elapsedHours > 4 && isCookedFood) {
    return {
      status: 'SPOILED',
      safeHoursRemaining: 0,
      confidence: 1.0,
      reasonCode: 'exceeded_time_room_temp',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: true,
    };
  }

  // Hard Rule 3: Open dairy over 2 hours
  if (
    input.foodType === 'dairy' &&
    input.packaging === 'open' &&
    elapsedHours > 2 &&
    input.storageTemp !== 'refrigerated'
  ) {
    return {
      status: 'SPOILED',
      safeHoursRemaining: 0,
      confidence: 1.0,
      reasonCode: 'open_dairy_expired',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: true,
    };
  }

  // Determine maximum safe duration based on storage and food type
  let maxSafeHours = 4; // default conservative room temp
  if (input.storageTemp === 'refrigerated') {
    maxSafeHours = input.packaging === 'sealed' ? 36 : 24;
  } else if (input.storageTemp === 'hot_held') {
    maxSafeHours = 6;
  } else {
    // room_temp
    maxSafeHours = input.packaging === 'sealed' ? 5 : 4;
    if (input.foodType === 'fruit' || input.foodType === 'packaged') {
      maxSafeHours = 12;
    }
  }

  const hoursRemainingFromCooking = Math.max(0, maxSafeHours - elapsedHours);
  const effectiveSafeHours = Math.min(hoursRemainingFromCooking, hoursUntilExpiry);
  const roundedHours = Math.round(effectiveSafeHours * 10) / 10;

  if (roundedHours <= 0) {
    return {
      status: 'SPOILED',
      safeHoursRemaining: 0,
      confidence: 0.95,
      reasonCode: input.storageTemp === 'room_temp' ? 'exceeded_time_room_temp' : 'max_safe_time_exceeded',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: true,
    };
  }

  // Approaching expiry if under 2 hours remaining
  if (roundedHours <= 2) {
    return {
      status: 'NEAR_EXPIRY',
      safeHoursRemaining: roundedHours,
      confidence: 0.9,
      reasonCode: 'approaching_limit',
      disclaimer: DISCLAIMER_TEXT,
      isBlockedUnsafe: false,
    };
  }

  return {
    status: 'FRESH',
    safeHoursRemaining: roundedHours,
    confidence: 0.92,
    reasonCode: 'time_temp_ok',
    disclaimer: DISCLAIMER_TEXT,
    isBlockedUnsafe: false,
  };
}
