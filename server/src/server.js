import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('[UniCare] Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`[UniCare] Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[UniCare] Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
