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
import { logger } from '../logger';
import { prisma } from '../db';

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
// HELPERS
// =============================================================================

const handleError = (error: unknown, message: string, res: Response) => {
  logger.error({ error }, message);
  res.status(500).json({ error: 'Internal server error' });
};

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
    handleError(error, 'Failed to list universes', res);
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
      handleError(error, 'Failed to create universe', res);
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
    handleError(error, 'Failed to fetch universe', res);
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
    handleError(error, 'Failed to join universe', res);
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
    handleError(error, 'Failed to leave universe', res);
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
    handleError(error, 'Failed to fetch player data', res);
  }
});

/**
 * GET /universes/:id/map
 * Get map viewport (islands in a specific area)
 *
 * Query params:
 * - minX: Minimum X coordinate (default: 0)
 * - maxX: Maximum X coordinate (default: 100)
 * - minY: Minimum Y coordinate (default: 0)
 * - maxY: Maximum Y coordinate (default: 100)
 *
 * Returns all islands within the specified rectangle.
 * Maximum viewport size is 200x200 to prevent database overload.
 */
router.get('/:id/map', authRequired, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const minX = Number(req.query.minX) || 0;
  const maxX = Number(req.query.maxX) || 100;
  const minY = Number(req.query.minY) || 0;
  const maxY = Number(req.query.maxY) || 100;

  // Validate viewport size (prevent abuse)
  if (maxX - minX > 200 || maxY - minY > 200) {
    return res.status(400).json({
      error: 'Viewport too large. Maximum size is 200x200.',
    });
  }

  // Validate coordinates
  if (minX < 0 || minY < 0 || maxX < minX || maxY < minY) {
    return res.status(400).json({
      error: 'Invalid coordinates',
    });
  }

  try {
    const universe = await prisma.universe.findUnique({ where: { id } });
    if (!universe) {
      return res.status(404).json({ error: 'Universe not found' });
    }

    const player = await prisma.player.findUnique({
      where: { userId_universeId: { userId: req.userId!, universeId: id } },
      select: { id: true },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    const islands = await prisma.island.findMany({
      where: {
        universeId: id,
        x: { gte: minX, lte: maxX },
        y: { gte: minY, lte: maxY },
      },
      select: {
        id: true,
        x: true,
        y: true,
        type: true,
        name: true,
        colonizedAt: true,
        // Only send player info if island is colonized
        player: {
          select: {
            id: true,
            points: true,
            user: {
              select: {
                displayName: true,
              },
            },
          },
        },
      },
      // Limit to prevent abuse
      take: 1000,
    });

    res.json({
      viewport: {
        minX,
        maxX,
        minY,
        maxY,
      },
      islands,
      count: islands.length,
    });
  } catch (error) {
    handleError(error, 'Failed to fetch map viewport', res);
  }
});

export default router;
