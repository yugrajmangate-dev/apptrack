// Builds the Express app without starting it, so tests can use it directly.
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { applicationsRouter } from './routes/applications.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp({ clientOrigin } = {}) {
  const app = express();
  if (clientOrigin) app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
  });
  app.use('/api/applications', applicationsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
