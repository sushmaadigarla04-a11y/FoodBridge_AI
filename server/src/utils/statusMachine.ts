import Donation, { DonationStatus } from '../models/Donation';

/**
 * Valid state transitions mapping
 */
export const VALID_TRANSITIONS: Record<DonationStatus, DonationStatus[]> = {
  PENDING: ['ASSESSED', 'REJECTED_UNSAFE', 'CANCELLED'],
  ASSESSED: ['LISTED', 'REJECTED_UNSAFE', 'CANCELLED'],
  LISTED: ['CLAIMED', 'EXPIRED', 'CANCELLED'],
  CLAIMED: ['DISPATCHED', 'LISTED', 'CANCELLED'], // Can release back to LISTED
  DISPATCHED: ['EN_ROUTE_TO_DONOR', 'LISTED', 'CANCELLED'],
  EN_ROUTE_TO_DONOR: ['PICKED_UP', 'LISTED', 'CANCELLED'], // Refusal returns to LISTED
  PICKED_UP: ['EN_ROUTE_TO_DISTRIBUTION', 'CANCELLED'],
  EN_ROUTE_TO_DISTRIBUTION: ['ARRIVED', 'CANCELLED'],
  ARRIVED: ['DISTRIBUTED', 'REJECTED_UNSAFE'], // Can reject on arrival inspection
  DISTRIBUTED: ['DELIVERED_PENDING_PROOF'],
  DELIVERED_PENDING_PROOF: ['COMPLETED'], // Requires proof photos
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
  REJECTED_UNSAFE: [],
};

export function canTransition(from: DonationStatus, to: DonationStatus): boolean {
  const allowed = VALID_TRANSITIONS[from];
  return Boolean(allowed && allowed.includes(to));
}

/**
 * Transitions a donation to a new status with validation and event logging.
 * Rejects COMPLETED unless at least one valid proof photo exists.
 */
export async function transitionDonation(
  donationId: string,
  newStatus: DonationStatus,
  actor: string,
  note?: string
) {
  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw Object.assign(new Error('Donation not found'), { statusCode: 404 });
  }

  const currentStatus = donation.status;
  if (!canTransition(currentStatus, newStatus)) {
    throw Object.assign(
      new Error(`Transition not allowed from ${currentStatus} to ${newStatus}`),
      { statusCode: 400 }
    );
  }

  // Spec Rule: Server rejects COMPLETED unless at least one valid proof photo exists.
  if (newStatus === 'COMPLETED') {
    if (!donation.proof || !donation.proof.photos || donation.proof.photos.length === 0) {
      throw Object.assign(
        new Error('COMPLETED blocked: At least one proof photo is required'),
        { statusCode: 400, code: 'PROOF_REQUIRED' }
      );
    }
  }

  donation.status = newStatus;
  donation.events.push({
    status: newStatus,
    timestamp: new Date(),
    actor,
    note,
  });

  await donation.save();
  return donation;
}
