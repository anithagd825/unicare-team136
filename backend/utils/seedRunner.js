require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('./seedData');
const User = require('../models/User');

async function run() {
  await connectDB();
  const count = await User.countDocuments();
  if (count > 0) {
    console.log('[Seed] Database already contains users. Skipping seed.');
  } else {
    await seedDatabase();
    console.log('[Seed] Demo dataset inserted successfully.');
  }
  await disconnectDB();
}

run().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
