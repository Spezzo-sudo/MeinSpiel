import express from 'express';
import { env } from './config';
import { logger } from './logger';
import { authRouter } from './routes/auth';
import { lobbiesRouter } from './routes/lobbies';
import { meRouter } from './routes/me';
import { requestLoggerMiddleware } from './middleware/requestLogger';

export function createApp() {
  const app = express();

  app.use(requestLoggerMiddleware);
  app.use(express.json());

  app.use('/auth', authRouter);
  app.use('/me', meRouter);
  app.use('/lobbies', lobbiesRouter);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', env: env.NODE_ENV, timestamp: new Date().toISOString() });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error({ err }, 'Unhandled error');
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
