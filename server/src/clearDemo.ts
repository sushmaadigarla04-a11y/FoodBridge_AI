import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User';
import Vehicle from './models/Vehicle';
import Donation from './models/Donation';
import InviteCode from './models/InviteCode';
import { connectDB } from './config/db';

async function clearDemo() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Clear demo script cannot run in production mode.');
    process.exit(1);
  }

  await connectDB();
  console.log('Clearing all demo accounts, vehicles, donations, and invite codes...');

  const userResult = await User.deleteMany({ email: { $regex: /@foodbridge\.org$/ } });
  const vehicleResult = await Vehicle.deleteMany({});
  const donationResult = await Donation.deleteMany({});
  const inviteResult = await InviteCode.deleteMany({});

  console.log(`Deleted ${userResult.deletedCount} demo users`);
  console.log(`Deleted ${vehicleResult.deletedCount} vehicles`);
  console.log(`Deleted ${donationResult.deletedCount} donations`);
  console.log(`Deleted ${inviteResult.deletedCount} invite codes`);
  console.log('Demo data cleared successfully.');

  await mongoose.disconnect();
}

clearDemo().catch((err) => {
  console.error('Error clearing demo data:', err);
  process.exit(1);
});
