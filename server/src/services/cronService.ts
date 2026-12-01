import cron from 'node-cron';
import Donation from '../models/Donation';
import Notification from '../models/Notification';

export function initCronJobs() {
  // Run every 5 minutes: check for expired listings
  cron.schedule('*/5 * * * *', async () => {
    try {
      const now = new Date();
      // Listings still in 'LISTED' where bestBefore has passed
      const expiredListings = await Donation.find({
        status: 'LISTED',
        bestBefore: { $lte: now },
      });

      for (const donation of expiredListings) {
        donation.status = 'EXPIRED';
        donation.events.push({
          status: 'EXPIRED',
          timestamp: now,
          actor: 'SYSTEM_CRON',
          note: 'Listing expired automatically past best-before time',
        });
        await donation.save();

        // Notify donor
        await Notification.create({
          userId: donation.donorId,
          code: 'notifications.expired',
          params: { name: donation.foodName },
          read: false,
        });
      }

      // Check for deliveries pending proof over 24 hours
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const overdueDeliveries = await Donation.find({
        status: 'DELIVERED_PENDING_PROOF',
        updatedAt: { $lte: twentyFourHoursAgo },
      });

      for (const d of overdueDeliveries) {
        // Flag to admin event log if not already logged
        const alreadyFlagged = d.events.some((e) => e.note?.includes('OVERDUE_PROOF_24H'));
        if (!alreadyFlagged) {
          d.events.push({
            status: d.status,
            timestamp: now,
            actor: 'SYSTEM_CRON',
            note: 'OVERDUE_PROOF_24H: Proof of distribution pending for more than 24 hours',
          });
          await d.save();
        }
      }
    } catch (err) {
      console.error('Error running cron job:', err);
    }
  });

  console.log('Cron jobs initialized: Expired listings (*/5) & Overdue proof checks');
}
