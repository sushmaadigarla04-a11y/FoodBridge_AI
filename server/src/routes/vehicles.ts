import { Router, Request, Response } from 'express';
import { z } from 'zod';
import Vehicle from '../models/Vehicle';
import { verifyAuth, requireRole } from '../middleware/auth';

const router = Router();

const vehicleSchema = z.object({
  type: z.enum(['bike', 'auto', 'van']),
  registrationNumber: z.string().min(4).toUpperCase(),
  capacityKg: z.number().positive(),
});

// GET /api/vehicles - List vehicles for NGO
router.get('/', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const vehicles = await Vehicle.find({ ngoId: (req as any).user._id, isActive: true });
    res.json(vehicles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vehicles - Add new vehicle
router.post('/', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const data = vehicleSchema.parse(req.body);
    const vehicle = new Vehicle({
      ngoId: (req as any).user._id,
      type: data.type,
      registrationNumber: data.registrationNumber,
      capacityKg: data.capacityKg,
      isActive: true,
    });
    await vehicle.save();
    res.status(201).json(vehicle);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/vehicles/:id - Deactivate vehicle
router.delete('/:id', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    await Vehicle.findOneAndUpdate(
      { _id: req.params.id, ngoId: (req as any).user._id },
      { isActive: false }
    );
    res.json({ message: 'Vehicle removed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
