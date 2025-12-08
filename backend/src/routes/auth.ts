import express from 'express';
import { z } from 'zod';
import { signToken } from '../middleware/auth';
import { validateBody, ValidatedRequest } from '../middleware/validation';
import { createUser, serializeUser, verifyCredentials } from '../services/userService';

const router = express.Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(50).optional()
});
type RegisterBody = z.infer<typeof registerSchema>;

router.post('/register', validateBody(registerSchema), async (req, res) => {
  try {
    const { email, password, displayName } = (req as ValidatedRequest<RegisterBody>).validatedBody;
    const user = await createUser({ email, password, displayName });
    const token = signToken(user.id);
    return res.status(201).json({ user: serializeUser(user), token });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      return res.status(409).json({ error: 'E-Mail bereits registriert' });
    }
    return res.status(500).json({ error: 'Registrierung fehlgeschlagen' });
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});
type LoginBody = z.infer<typeof loginSchema>;

router.post('/login', validateBody(loginSchema), async (req, res) => {
  const { email, password } = (req as ValidatedRequest<LoginBody>).validatedBody;

  const user = await verifyCredentials(email, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = signToken(user.id);
  return res.json({ user: serializeUser(user), token });
});

router.post('/logout', (_req, res) => {
  return res.status(204).send();
});

export const authRouter = router;
