import { createServer } from 'http';
import { createApp } from './app';
import { env } from './config';
import { logger } from './logger';

const app = createApp();
const server = createServer(app);

server.listen(env.PORT, '0.0.0.0', () => {
  logger.info(`Backend listening on port ${env.PORT}`);
});
