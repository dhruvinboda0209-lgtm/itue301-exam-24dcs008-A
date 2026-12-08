require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const SALT_ROUNDS = 10;

/**
 * Safely seeds a doctor User account for development/testing without overwriting
 * existing user accounts or credentials.
 */
const seedDoctorUser = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('[SEED:DOCTOR] MONGO_URI is missing in .env');
    process.exit(1);
  }

  const email = (process.env.DOCTOR_SEED_EMAIL || 'doctor@medislot.com').toLowerCase().trim();
  const password = process.env.DOCTOR_SEED_PASSWORD || 'Doctor@123';
  const name = process.env.DOCTOR_SEED_NAME || 'Dr. Ananya Mehta';
  const phone = process.env.DOCTOR_SEED_PHONE || '9876501234';

  try {
    await mongoose.connect(uri);
    console.log('[SEED:DOCTOR] Connected to MongoDB.');

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log(
        `[SEED:DOCTOR] Account already exists for ${email} (role: ${existingUser.role}). No changes made.`
      );
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'doctor',
    });

    console.log(`[SEED:DOCTOR] Created doctor login account for ${email} (role: doctor).`);
    process.exit(0);
  } catch (error) {
    console.error(`[SEED:DOCTOR] Failed: ${error.message}`);
    process.exit(1);
  }
};

seedDoctorUser();
