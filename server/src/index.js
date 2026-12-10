import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.js';
import { getRepository } from './repositories/index.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRoutes);

// Global error handler
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

async function startServer() {
  const repo = getRepository();
  await repo.getState(); // Ensures JSON store is seeded on boot

  app.listen(PORT, () => {
    console.log(`[ReliefSwarm AI] Command backend running on http://localhost:${PORT}`);
  });
}

startServer();
