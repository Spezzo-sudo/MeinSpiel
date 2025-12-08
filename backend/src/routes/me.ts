import express from 'express';
import { z } from 'zod';
import { authRequired, AuthenticatedRequest } from '../middleware/auth';
import { validateBody, ValidatedRequest } from '../middleware/validation';
import { findById, serializeUser, updateProfile } from '../services/userService';

const router = express.Router();

router.get('/', authRequired, async (req: AuthenticatedRequest, res) => {
  const user = req.userId ? await findById(req.userId) : undefined;
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.json({ user: serializeUser(user) });
});

const updateSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  avatarUrl: z.string().url().optional()
});
type UpdateBody = z.infer<typeof updateSchema>;

router.patch('/', authRequired, validateBody(updateSchema), async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const updated = await updateProfile(req.userId, (req as ValidatedRequest<UpdateBody>).validatedBody);
    return res.json({ user: serializeUser(updated) });
  } catch (err) {
    if (err instanceof Error && err.name === 'NotFoundError') {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(500).json({ error: 'Update failed' });
  }
});

export const meRouter = router;
