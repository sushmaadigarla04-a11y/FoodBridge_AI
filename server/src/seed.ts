import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User';
import Vehicle from './models/Vehicle';
import Donation from './models/Donation';
import InviteCode from './models/InviteCode';
import { connectDB } from './config/db';

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Seed script cannot run in production mode.');
    process.exit(1);
  }

  if (process.env.SEED_DEMO !== 'true') {
    console.error('ERROR: SEED_DEMO=true environment variable is required to run the seed script.');
    process.exit(1);
  }

  await connectDB();
  console.log('Seeding demo accounts for FoodBridge (SEED_DEMO=true)...');

  // Clear existing demo accounts and test vehicles/donations/invites
  await User.deleteMany({ email: { $regex: /@foodbridge\.org$/ } });
  await Vehicle.deleteMany({});
  await Donation.deleteMany({});
  await InviteCode.deleteMany({});

  // 1. Demo Admin
  const admin = await User.create({
    firebaseUid: 'demo-admin-uid',
    name: 'Platform Administrator',
    email: 'admin@foodbridge.org',
    phone: '9876543210',
    role: 'admin',
    isVerified: true,
    verified: true,
    consentTimestamp: new Date(),
    consentPolicyVersion: '1.0',
    preferredLanguage: 'en',
  });
  console.log('Created Admin:', admin.email);

  // 2. Demo Donor
  const donor = await User.create({
    firebaseUid: 'demo-donor-uid',
    name: 'Madurai Heritage Kitchen',
    email: 'donor@foodbridge.org',
    phone: '9876543211',
    role: 'donor',
    address: 'Anna Salai, Madurai, Tamil Nadu 625001',
    location: {
      type: 'Point',
      coordinates: [78.1193, 9.9195],
    },
    isVerified: true,
    verified: true,
    consentTimestamp: new Date(),
    consentPolicyVersion: '1.0',
    preferredLanguage: 'te',
  });
  console.log('Created Donor:', donor.email);

  // 3. Demo NGO
  const ngo = await User.create({
    firebaseUid: 'demo-ngo-uid',
    name: 'Madurai Food Aid Foundation',
    email: 'ngo@foodbridge.org',
    phone: '9876543212',
    role: 'ngo',
    organizationName: 'Madurai Food Aid Foundation',
    organizationType: 'orgTypeNGO',
    address: '45 Lake View Road, K.K. Nagar, Madurai, Tamil Nadu 625020',
    distributionAddress: 'Community Center, Anna Nagar, Madurai, Tamil Nadu 625020',
    serviceRadiusKm: 25,
    location: {
      type: 'Point',
      coordinates: [78.1450, 9.9320],
    },
    isVerified: true,
    verified: true,
    verifiedAt: new Date(),
    verifiedBy: admin._id,
    consentTimestamp: new Date(),
    consentPolicyVersion: '1.0',
    preferredLanguage: 'ta',
  });
  console.log('Created NGO:', ngo.email);

  // 4. Demo Fleet Vehicles for NGO
  const bike = await Vehicle.create({
    ngoId: ngo._id,
    type: 'bike',
    registrationNumber: 'TN-59-AB-1234',
    capacityKg: 10,
    isActive: true,
  });

  const auto = await Vehicle.create({
    ngoId: ngo._id,
    type: 'auto',
    registrationNumber: 'TN-59-CD-5678',
    capacityKg: 100,
    isActive: true,
  });

  const van = await Vehicle.create({
    ngoId: ngo._id,
    type: 'van',
    registrationNumber: 'TN-59-EF-9012',
    capacityKg: 450,
    isActive: true,
  });
  console.log('Created NGO Fleet: Bike (10kg), Auto (100kg), Van (450kg)');

  // 5. Demo Driver
  const driver = await User.create({
    firebaseUid: 'demo-driver-uid',
    name: 'Raju Selvam',
    email: 'driver@foodbridge.org',
    phone: '9876543213',
    role: 'driver',
    driverStatus: 'APPROVED',
    ngoId: ngo._id,
    vehicleId: auto._id,
    isOnline: true,
    lastLocation: {
      type: 'Point',
      coordinates: [78.1250, 9.9220],
    },
    lastLocationAt: new Date(),
    isVerified: true,
    verified: true,
    consentTimestamp: new Date(),
    consentPolicyVersion: '1.0',
    preferredLanguage: 'hi',
  });
  console.log('Created Driver:', driver.email);

  // 6. Demo Pending Driver (Join Request)
  const pendingDriver = await User.create({
    firebaseUid: 'demo-pending-driver-uid',
    name: 'Karthik Raja',
    email: 'pendingdriver@foodbridge.org',
    phone: '9876543219',
    role: 'driver',
    requestedNgoId: ngo._id,
    driverStatus: 'PENDING_NGO_APPROVAL',
    drivingLicence: 'TN5920230004567',
    vehicleType: 'bike',
    isVerified: false,
    verified: false,
    consentTimestamp: new Date(),
    consentPolicyVersion: '1.0',
    preferredLanguage: 'ta',
  });
  console.log('Created Pending Driver Request:', pendingDriver.email);

  // 7. Demo Invite Code for NGO
  const inviteCode = await InviteCode.create({
    code: 'FBDRV123',
    ngoId: ngo._id,
    createdBy: ngo._id,
    isRevoked: false,
  });
  console.log('Created Demo Invite Code:', inviteCode.code);

  console.log('\nSeed completed successfully! (Zero donations created per Task 2 spec)');
  console.log('Demo Accounts:');
  console.log('  Donor:          donor@foodbridge.org          (Telugu default)');
  console.log('  NGO:            ngo@foodbridge.org            (Tamil default)');
  console.log('  Driver:         driver@foodbridge.org         (Hindi default, APPROVED)');
  console.log('  Pending Driver: pendingdriver@foodbridge.org  (Tamil default, PENDING_NGO_APPROVAL)');
  console.log('  Admin:          admin@foodbridge.org          (English default)');
  console.log('  All passwords: demo1234\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
