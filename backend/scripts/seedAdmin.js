import dns from 'dns';

dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const seedAdminAccount = async ({
  mongoUri = process.env.MONGODB_URI,
  name = process.env.SEED_ADMIN_NAME,
  email = process.env.SEED_ADMIN_EMAIL,
  password = process.env.SEED_ADMIN_PASSWORD,
  manageConnection = true,
} = {}) => {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';

  if (manageConnection && (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster>'))) {
    throw new Error('MONGODB_URI must be configured in backend/.env before seeding an admin.');
  }

  if (!cleanName || cleanName.length < 2) {
    throw new Error('SEED_ADMIN_NAME is required (at least 2 characters).');
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('SEED_ADMIN_EMAIL must be a valid email address.');
  }
  if (cleanPassword.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD is required (at least 8 characters).');
  }

  if (manageConnection) {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  }

  try {
    const existing = await User.findOne({ email: cleanEmail });

    if (existing) {
      if (existing.role === 'admin') {
        return { created: false, skipped: true, reason: 'admin_already_exists', email: cleanEmail };
      }
      throw new Error(
        `A non-admin account already exists with email ${cleanEmail}. Refusing to overwrite role.`
      );
    }

    const admin = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
      role: 'admin',
      college: 'CampusConnect Administration',
    });

    return { created: true, skipped: false, email: admin.email, id: admin._id.toString() };
  } finally {
    if (manageConnection && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

// Run directly when executed from CLI (`node scripts/seedAdmin.js`)
const isDirectExecution =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/scripts/seedAdmin.js');

if (isDirectExecution) {
  seedAdminAccount()
    .then((result) => {
      if (result.skipped) {
        console.log(`[Seed] Skipped: Admin account already exists for ${result.email}`);
      } else {
        console.log(`[Seed] Success: Created admin account for ${result.email}`);
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error(`[Seed] Error: ${error.message}`);
      process.exit(1);
    });
}
