import 'dotenv/config';
import app from './app.ts';
import { verifyDatabaseConnection } from './config/db.ts';

const port = Number(process.env['PORT']) || 5000;

async function startServer() {
  try {
    await verifyDatabaseConnection();
  } catch (err) {
    console.error('Warning: MySQL connection check failed at startup:', err);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`FinWise AI backend running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FinWise AI backend:', err);
  process.exit(1);
});
