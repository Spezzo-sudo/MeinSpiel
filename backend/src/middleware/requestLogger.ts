import { randomUUID } from 'crypto';
import express from 'express';
import pinoHttp from 'pino-http';
import { env } from '../config';
import { logger } from '../logger';

type RequestWithId = express.Request & { id?: string };

const httpLogger = pinoHttp({
  logger,
  autoLogging: env.NODE_ENV !== 'test',
  genReqId: (req, _res) => {
    const headerId = req.headers['x-request-id'];
    if (typeof headerId === 'string' && headerId.trim().length > 0) {
      return headerId;
    }
    if (Array.isArray(headerId) && headerId[0]) {
      return headerId[0];
    }

    return randomUUID();
  },
  customProps: (req) => ({ requestId: (req as RequestWithId).id })
});

export const requestLoggerMiddleware: express.RequestHandler = (req, res, next) => {
  httpLogger(req, res, (err) => {
    const reqWithId = req as RequestWithId;
    if (reqWithId.id) {
      res.setHeader('X-Request-Id', reqWithId.id);
    }
    next(err);
  });
};
