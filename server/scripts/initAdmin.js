import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const initAdmin = async () => {
  await connectDB();

  const name = process.env.ADMIN_NAME || 'Platform Administrator';
  const email = (process.env.ADMIN_EMAIL || 'admin@quizify.local').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'AdminQuizify123!';

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.isActive = true;
      await existing.save();
      console.log(`Updated existing user ${email} to admin role.`);
    } else {
      console.log(`Administrator account already exists: ${email}`);
    }
  } else {
    await User.create({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
      institution: 'Quizify Administration',
      bio: 'System Administrator'
    });
    console.log(`Administrator account initialized: ${email}`);
  }

  await mongoose.disconnect();
};

initAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Admin initialization failed:', err);
    process.exit(1);
  });
