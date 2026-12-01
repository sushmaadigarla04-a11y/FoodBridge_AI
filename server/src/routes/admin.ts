import { Router, Request, Response } from 'express';
import User from '../models/User';
import Donation from '../models/Donation';
import { verifyAuth, requireRole } from '../middleware/auth';

const router = Router();

// GET /api/admin/ngos/pending - List unverified NGOs
router.get('/ngos/pending', verifyAuth, requireRole(['admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const ngos = await User.find({ role: 'ngo', isVerified: false });
    res.json(ngos);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/ngos/:id/verify - Approve NGO verification
router.post('/ngos/:id/verify', verifyAuth, requireRole(['admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const ngo = await User.findByIdAndUpdate(
      req.params.id,
      {
        isVerified: true,
        verified: true,
        verifiedAt: new Date(),
        verifiedBy: (req as any).user._id,
      },
      { new: true }
    );
    res.json({ message: 'NGO verified successfully', ngo });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/ngos/:id/reject - Reject NGO
router.post('/ngos/:id/reject', verifyAuth, requireRole(['admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason } = req.body;
    await User.findByIdAndUpdate(req.params.id, {
      isVerified: false,
      verified: false,
    });
    res.json({ message: `NGO rejected: ${reason || 'Incomplete documentation'}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/donations - All donations
router.get('/donations', verifyAuth, requireRole(['admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const donations = await Donation.find()
      .populate('donorId', 'name email')
      .populate('claimedByNGO', 'organizationName email')
      .populate('assignedDriver', 'name phone')
      .sort({ createdAt: -1 });
    res.json(donations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/stats - Live database impact counts (ONLY real counts)
router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const completedDonations = await Donation.find({ status: 'COMPLETED' });

    const totalDonations = completedDonations.length;
    let totalServings = 0;
    let totalWeightKg = 0;

    for (const d of completedDonations) {
      totalServings += d.proof?.peopleServed || d.servings || 0;
      totalWeightKg += d.weightKg || 0;
    }

    res.json({
      totalDonations,
      totalServings,
      totalWeightKg: Math.round(totalWeightKg * 10) / 10,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
