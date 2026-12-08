require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

const DOCTORS_SEED_DATA = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Joshi',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
];

const seedDoctors = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('[SEED] MONGO_URI is missing in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log('[SEED] Connected to MongoDB.');

    for (const doc of DOCTORS_SEED_DATA) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const total = await Doctor.countDocuments();
    console.log(`[SEED] Seeded doctors successfully. Total doctors in DB: ${total}`);
    process.exit(0);
  } catch (error) {
    console.error(`[SEED] Failed to seed doctors: ${error.message}`);
    process.exit(1);
  }
};

seedDoctors();
