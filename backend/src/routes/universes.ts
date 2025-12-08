/**
 * Universe Routes
 *
 * Endpoints for universe management and player joining.
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authRequired, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import {
  createUniverse,
  listUniverses,
  getUniverse,
  joinUniverse,
  leaveUniverse,
  getPlayerInUniverse,
  serializeUniverse,
} from '../game/universeService';
import { UNIVERSE_SPEEDS } from '../game/gameConfig';

const router = Router();

// =============================================================================
// SCHEMAS
// =============================================================================

const createUniverseSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().max(500).optional(),
  speed: z.enum(['slow', 'normal', 'fast', 'blitz']).optional(),
  settings: z.record(z.unknown()).optional(),
});

// =============================================================================
// ROUTES
// =============================================================================

/**
 * GET /universes
 * List all active universes
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const universes = await listUniverses();
    res.json({ universes });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /universes
 * Create a new universe (admin only in production)
 */
router.post(
  '/',
  authRequired,
  validate(createUniverseSchema),
  async (req: Request, res: Response) => {
    try {
      const result = await createUniverse(req.body);

      if ('error' in result) {
        if (result.error === 'NAME_TAKEN') {
          return res.status(409).json({ error: 'Universe name already taken' });
        }
        if (result.error === 'INVALID_SPEED') {
          return res.status(400).json({ error: 'Invalid universe speed' });
        }
        return res.status(400).json({ error: result.error });
      }

      res.status(201).json({ universe: serializeUniverse(result.universe) });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * GET /universes/:id
 * Get universe details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const result = await getUniverse(req.params.id);

    if ('error' in result) {
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Universe not found' });
      }
      return res.status(400).json({ error: result.error });
    }

    res.json({ universe: result.universe });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /universes/:id/join
 * Join a universe (creates player and assigns starting island)
 */
router.post('/:id/join', authRequired, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await joinUniverse(req.userId!, req.params.id);

    if ('error' in result) {
      switch (result.error) {
        case 'UNIVERSE_NOT_FOUND':
          return res.status(404).json({ error: 'Universe not found' });
        case 'UNIVERSE_INACTIVE':
          return res.status(400).json({ error: 'Universe is no longer active' });
        case 'ALREADY_JOINED':
          return res.status(409).json({ error: 'Already joined this universe' });
        case 'NO_AVAILABLE_ISLANDS':
          return res.status(503).json({ error: 'No available islands, try again later' });
        default:
          return res.status(400).json({ error: result.error });
      }
    }

    res.status(201).json(result.result);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /universes/:id/leave
 * Leave a universe
 */
router.post('/:id/leave', authRequired, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await leaveUniverse(req.userId!, req.params.id);

    if ('error' in result) {
      if (result.error === 'NOT_IN_UNIVERSE') {
        return res.status(404).json({ error: 'Not a member of this universe' });
      }
      return res.status(400).json({ error: result.error });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /universes/:id/player
 * Get current user's player data in a universe
 */
router.get('/:id/player', authRequired, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await getPlayerInUniverse(req.userId!, req.params.id);

    if ('error' in result) {
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Not a member of this universe' });
      }
      return res.status(400).json({ error: result.error });
    }

    res.json({ player: result.player });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
