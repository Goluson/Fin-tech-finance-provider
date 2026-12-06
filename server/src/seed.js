// Creates (or resets) the admin account:  npm run seed
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import config from './config.js';
import User from './models/User.js';

const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

await mongoose.connect(config.mongoUri);
await User.findOneAndUpdate(
  { email },
  { email, passwordHash: await bcrypt.hash(password, 12), role: 'ADMIN', companyName: process.env.ADMIN_COMPANY || 'Finance Team' },
  { upsert: true, new: true, setDefaultsOnInsert: true }
);
console.log(`Admin ready -> email: ${email}  password: ${password}`);
await mongoose.disconnect();
