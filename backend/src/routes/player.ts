/**
 * Player Routes
 *
 * Endpoints for player game data, resources, and buildings.
 */

import { Router, Response } from 'express';
import { z } from 'zod';
import { authRequired, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { prisma } from '../db';
import { getPlayerResources, syncResources } from '../game/resourceService';
import {
  getIslandBuildings,
  startConstruction,
  cancelConstruction,
  getBuildQueue,
  processCompletedConstructions,
} from '../game/buildingService';
import { BUILDINGS, type BuildingType } from '../game/gameConfig';

const router = Router();

// All routes require authentication
router.use(authRequired);

// =============================================================================
// SCHEMAS
// =============================================================================

const buildSchema = z.object({
  buildingType: z.string().refine(
    (val) => Object.values(BUILDINGS).includes(val as BuildingType),
    { message: 'Invalid building type' }
  ),
});

// =============================================================================
// PLAYER DATA ROUTES
// =============================================================================

/**
 * GET /player/:universeId
 * Get player overview in a specific universe
 */
router.get('/:universeId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const player = await prisma.player.findUnique({
      where: {
        userId_universeId: {
          userId: req.userId!,
          universeId: req.params.universeId,
        },
      },
      include: {
        islands: {
          select: {
            id: true,
            sector: true,
            position: true,
            name: true,
            type: true,
          },
        },
        user: {
          select: {
            displayName: true,
            avatarUrl: true,
          },
        },
        universe: {
          select: {
            name: true,
            speed: true,
          },
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    // Process any completed constructions
    const completed = await processCompletedConstructions(player.id);

    // Get current resources
    const resources = await getPlayerResources(player.id);
    if ('error' in resources) {
      return res.status(500).json({ error: resources.error });
    }

    res.json({
      player: {
        id: player.id,
        displayName: player.user.displayName,
        avatarUrl: player.user.avatarUrl,
        universe: player.universe,
        points: player.points,
        isActive: player.isActive,
        createdAt: player.createdAt,
      },
      resources,
      islands: player.islands,
      completedBuildings: completed.completed,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /player/:universeId/resources
 * Get current resources (lazy calculation)
 */
router.get('/:universeId/resources', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const player = await prisma.player.findUnique({
      where: {
        userId_universeId: {
          userId: req.userId!,
          universeId: req.params.universeId,
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    const resources = await getPlayerResources(player.id);
    if ('error' in resources) {
      return res.status(500).json({ error: resources.error });
    }

    res.json({ resources });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// =============================================================================
// ISLAND & BUILDING ROUTES
// =============================================================================

/**
 * GET /player/:universeId/islands/:islandId
 * Get island details with buildings
 */
router.get('/:universeId/islands/:islandId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const player = await prisma.player.findUnique({
      where: {
        userId_universeId: {
          userId: req.userId!,
          universeId: req.params.universeId,
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    const island = await prisma.island.findUnique({
      where: { id: req.params.islandId },
      include: {
        buildings: true,
      },
    });

    if (!island) {
      return res.status(404).json({ error: 'Island not found' });
    }

    if (island.playerId !== player.id) {
      return res.status(403).json({ error: 'Not your island' });
    }

    // Process completed constructions first
    await processCompletedConstructions(player.id);

    // Get building info with upgrade details
    const buildingsResult = await getIslandBuildings(player.id, island.id);
    if ('error' in buildingsResult) {
      return res.status(500).json({ error: buildingsResult.error });
    }

    res.json({
      island: {
        id: island.id,
        sector: island.sector,
        position: island.position,
        name: island.name,
        type: island.type,
        colonizedAt: island.colonizedAt,
      },
      buildings: buildingsResult.buildings,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /player/:universeId/islands/:islandId/build
 * Start building construction/upgrade
 */
router.post(
  '/:universeId/islands/:islandId/build',
  validate(buildSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const player = await prisma.player.findUnique({
        where: {
          userId_universeId: {
            userId: req.userId!,
            universeId: req.params.universeId,
          },
        },
      });

      if (!player) {
        return res.status(404).json({ error: 'Not a member of this universe' });
      }

      // Process completed constructions first
      await processCompletedConstructions(player.id);

      const result = await startConstruction(
        player.id,
        req.params.islandId,
        req.body.buildingType as BuildingType
      );

      if ('error' in result) {
        switch (result.error) {
          case 'ISLAND_NOT_FOUND':
            return res.status(404).json({ error: 'Island not found' });
          case 'NOT_OWNER':
            return res.status(403).json({ error: 'Not your island' });
          case 'BUILD_QUEUE_FULL':
            return res.status(409).json({ error: 'Build queue is full' });
          case 'MAX_LEVEL_REACHED':
            return res.status(400).json({ error: 'Building is at max level' });
          case 'REQUIREMENTS_NOT_MET':
            return res.status(400).json({ error: 'Building requirements not met' });
          case 'INSUFFICIENT_RESOURCES':
            return res.status(400).json({ error: 'Not enough resources' });
          default:
            return res.status(400).json({ error: result.error });
        }
      }

      // Get updated resources
      const resources = await getPlayerResources(player.id);

      res.status(201).json({
        queueItem: result.queueItem,
        resources: 'error' in resources ? null : resources,
      });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * GET /player/:universeId/build-queue
 * Get current build queue
 */
router.get('/:universeId/build-queue', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const player = await prisma.player.findUnique({
      where: {
        userId_universeId: {
          userId: req.userId!,
          universeId: req.params.universeId,
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    // Process completed first
    const completed = await processCompletedConstructions(player.id);

    // Get current queue
    const queue = await getBuildQueue(player.id);

    res.json({
      queue: queue.queue,
      completed: completed.completed,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /player/:universeId/build-queue/:queueId
 * Cancel a construction
 */
router.delete('/:universeId/build-queue/:queueId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const player = await prisma.player.findUnique({
      where: {
        userId_universeId: {
          userId: req.userId!,
          universeId: req.params.universeId,
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Not a member of this universe' });
    }

    const result = await cancelConstruction(player.id, req.params.queueId);

    if ('error' in result) {
      switch (result.error) {
        case 'QUEUE_ITEM_NOT_FOUND':
          return res.status(404).json({ error: 'Queue item not found' });
        case 'NOT_OWNER':
          return res.status(403).json({ error: 'Not your construction' });
        case 'ALREADY_COMPLETED':
          return res.status(400).json({ error: 'Construction already completed' });
        default:
          return res.status(400).json({ error: result.error });
      }
    }

    // Get updated resources
    const resources = await getPlayerResources(player.id);

    res.json({
      refund: result.refund,
      resources: 'error' in resources ? null : resources,
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
