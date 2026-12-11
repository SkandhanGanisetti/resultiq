import app from './app.js';
import { env } from './config/env.js';
import { pool, testConnection } from './config/db.js';

async function start() {
  try {
    const time = await testConnection();
    console.log(`Database connected (server time: ${time.toISOString()})`);

    const server = app.listen(env.port, () => {
      console.log(`API running on http://localhost:${env.port}/api/v1 [${env.nodeEnv}]`);
    });

    const shutdown = async () => {
      console.log('Shutting down...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Could not connect to the database:', err.message);
    console.error('Check DATABASE_URL in your .env file and make sure PostgreSQL is running.');
    process.exit(1);
  }
}

start();
