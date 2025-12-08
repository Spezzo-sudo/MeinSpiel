import express from 'express';
import { z } from 'zod';
import { authRequired, AuthenticatedRequest } from '../middleware/auth';
import { validateBody, ValidatedRequest } from '../middleware/validation';
import { createLobby, joinLobby, leaveLobby, listOpenLobbies, serializeLobby, startLobby } from '../services/lobbyService';

const router = express.Router();

const createSchema = z.object({
  name: z.string().min(3).max(60),
  maxPlayers: z.number().int().min(2).max(8).default(4)
});
type CreateBody = z.infer<typeof createSchema>;

router.post('/', authRequired, validateBody(createSchema), async (req: AuthenticatedRequest, res) => {
  try {
    const { name, maxPlayers } = (req as ValidatedRequest<CreateBody>).validatedBody;
    const lobby = await createLobby({ name, maxPlayers, hostId: req.userId! });
    return res.status(201).json({ lobby: serializeLobby(lobby) });
  } catch (err) {
    if (err instanceof Error && err.message === 'HOST_NOT_FOUND') {
      return res.status(404).json({ error: 'Host nicht gefunden' });
    }
    return res.status(500).json({ error: 'Lobby konnte nicht erstellt werden' });
  }
});

router.get('/', authRequired, async (_req: AuthenticatedRequest, res) => {
  const lobbies = await listOpenLobbies();
  return res.json({ lobbies: lobbies.map(serializeLobby) });
});

router.post('/:id/join', authRequired, async (req: AuthenticatedRequest, res) => {
  const result = await joinLobby(req.params.id, req.userId!);
  if (result === 'NOT_FOUND') return res.status(404).json({ error: 'Lobby nicht gefunden' });
  if (result === 'ALREADY_STARTED') return res.status(409).json({ error: 'Lobby bereits gestartet' });
  if (result === 'FULL') return res.status(400).json({ error: 'Lobby ist voll' });

  return res.json({ lobby: serializeLobby(result) });
});

router.post('/:id/leave', authRequired, async (req: AuthenticatedRequest, res) => {
  const result = await leaveLobby(req.params.id, req.userId!);
  if (result === 'NOT_FOUND') return res.status(404).json({ error: 'Lobby nicht gefunden' });
  if (result === 'NOT_MEMBER') return res.status(404).json({ error: 'Nicht Mitglied der Lobby' });

  return res.json({ lobby: serializeLobby(result) });
});

router.post('/:id/start', authRequired, async (req: AuthenticatedRequest, res) => {
  const result = await startLobby(req.params.id, req.userId!);
  if (result === 'NOT_FOUND') return res.status(404).json({ error: 'Lobby nicht gefunden' });
  if (result === 'NOT_HOST') return res.status(403).json({ error: 'Nur der Host kann starten' });
  if (result === 'ALREADY_STARTED') return res.status(409).json({ error: 'Lobby bereits gestartet' });

  return res.json({ lobby: serializeLobby(result) });
});

export const lobbiesRouter = router;
