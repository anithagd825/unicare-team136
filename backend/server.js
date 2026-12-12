require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedIfEmpty } = require('./utils/seedData');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    if (process.env.AUTO_SEED !== 'false') {
      const seeded = await seedIfEmpty();
      if (seeded) {
        console.log('[Seed] Initialized UniCare demo data (users, departments, categories, linked cases).');
      }
    }

    app.listen(PORT, () => {
      console.log(`[Server] UniCare API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  }
}

startServer();
