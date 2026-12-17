import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import { Material } from '../models/Material.js';
import { ManufacturingProcess } from '../models/ManufacturingProcess.js';
import { Machine } from '../models/Machine.js';
import { PricingConfiguration } from '../models/PricingConfiguration.js';
import { INITIAL_MACHINES, INITIAL_MATERIALS, INITIAL_PROCESSES } from './defaultCatalog.js';

export async function ensureSeedData() {
  // Seed materials
  for (const mat of INITIAL_MATERIALS) {
    await Material.findOneAndUpdate(
      { code: mat.code },
      { $setOnInsert: mat },
      { upsert: true, new: true }
    );
  }

  // Seed processes
  for (const proc of INITIAL_PROCESSES) {
    await ManufacturingProcess.findOneAndUpdate(
      { code: proc.code },
      { $setOnInsert: proc },
      { upsert: true, new: true }
    );
  }

  // Seed global pricing configuration
  const existingConfig = await PricingConfiguration.findOne({ scope: 'global' });
  if (!existingConfig) {
    await PricingConfiguration.create({ scope: 'global' });
  }

  // Seed demo users only in non-production or when explicitly enabled via SEED_DEMO_USERS=true
  const allowDemoUsers = env.nodeEnv !== 'production' || env.seedDemoUsers;
  const usersCount = await User.countDocuments();
  if (allowDemoUsers && usersCount === 0) {
    const passHash = await User.hashPassword('Demo@1234');
    const admin = await User.create({
      name: 'Platform Admin',
      email: 'admin@machinex.in',
      passwordHash: passHash,
      role: 'admin',
      jobTitle: 'Operations Lead',
    });

    const mfgUser = await User.create({
      name: 'Apex Precision Works',
      email: 'manufacturer@machinex.in',
      passwordHash: passHash,
      role: 'manufacturer',
      jobTitle: 'Production Manager',
    });

    const mfgCompany = await Company.create({
      name: 'Apex Precision Manufacturing Pvt Ltd',
      type: 'manufacturer',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      capabilities: ['CNC Milling', 'CNC Turning', 'Sheet Metal', 'SLS 3D Printing'],
      certifications: ['ISO 9001:2015', 'AS9100D'],
      verified: true,
      ownerId: mfgUser._id,
    });
    mfgUser.companyId = mfgCompany._id;
    await mfgUser.save();

    const custUser = await User.create({
      name: 'Aarav Kulkarni',
      email: 'customer@machinex.in',
      passwordHash: passHash,
      role: 'customer',
      jobTitle: 'Mechanical Design Engineer',
    });

    const custCompany = await Company.create({
      name: 'Kulkarni Robotics India',
      type: 'customer',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      ownerId: custUser._id,
    });
    custUser.companyId = custCompany._id;
    await custUser.save();

    // Attach machines to manufacturer
    for (const machine of INITIAL_MACHINES) {
      await Machine.create({ ...machine, manufacturerId: mfgUser._id });
    }

    return { seededUsers: true, adminId: admin._id, manufacturerId: mfgUser._id, customerId: custUser._id };
  }

  const machineCount = await Machine.countDocuments();
  if (machineCount === 0) {
    const mfg = await User.findOne({ role: 'manufacturer' });
    for (const machine of INITIAL_MACHINES) {
      await Machine.create({ ...machine, manufacturerId: mfg?._id || null });
    }
  }

  return { seededUsers: false };
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].includes('seedDatabase');
if (isDirectRun) {
  connectDatabase()
    .then(async () => {
      const res = await ensureSeedData();
      console.log('Database seeded successfully:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

