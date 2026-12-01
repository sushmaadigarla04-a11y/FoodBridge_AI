import { describe, it, expect } from 'vitest';
import { canTransition, VALID_TRANSITIONS } from '../utils/statusMachine';

describe('Donation Status Machine Transitions', () => {
  it('allows valid forward progress from PENDING to ASSESSED to LISTED', () => {
    expect(canTransition('PENDING', 'ASSESSED')).toBe(true);
    expect(canTransition('ASSESSED', 'LISTED')).toBe(true);
    expect(canTransition('LISTED', 'CLAIMED')).toBe(true);
    expect(canTransition('CLAIMED', 'DISPATCHED')).toBe(true);
  });

  it('allows refusal during EN_ROUTE_TO_DONOR returning to LISTED', () => {
    expect(canTransition('EN_ROUTE_TO_DONOR', 'LISTED')).toBe(true);
  });

  it('allows rejection on arrival inspection (ARRIVED -> REJECTED_UNSAFE)', () => {
    expect(canTransition('ARRIVED', 'REJECTED_UNSAFE')).toBe(true);
  });

  it('prevents direct transition from PENDING to COMPLETED', () => {
    expect(canTransition('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransition('LISTED', 'COMPLETED')).toBe(false);
  });

  it('allows transition to COMPLETED only from DELIVERED_PENDING_PROOF', () => {
    expect(canTransition('DELIVERED_PENDING_PROOF', 'COMPLETED')).toBe(true);
    expect(canTransition('DISTRIBUTED', 'COMPLETED')).toBe(false);
  });

  it('ensures terminal states have no outgoing transitions', () => {
    expect(VALID_TRANSITIONS['COMPLETED']).toEqual([]);
    expect(VALID_TRANSITIONS['CANCELLED']).toEqual([]);
    expect(VALID_TRANSITIONS['EXPIRED']).toEqual([]);
    expect(VALID_TRANSITIONS['REJECTED_UNSAFE']).toEqual([]);
  });
});
