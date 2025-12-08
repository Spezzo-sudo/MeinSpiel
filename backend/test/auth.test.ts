import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Auth-Flows', () => {
  it('registriert und authentifiziert einen Nutzer', async () => {
    const registerResponse = await request(app)
      .post('/auth/register')
      .send({ email: 'test@example.com', password: 'supersecret', displayName: 'Tester' });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.user.email).toBe('test@example.com');
    expect(registerResponse.body).toHaveProperty('token');

    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'supersecret' });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body).toHaveProperty('token');
  });

  it('liefert Fehlermeldung für doppelte Registrierung', async () => {
    await request(app).post('/auth/register').send({ email: 'dupe@example.com', password: 'password123' });
    const duplicate = await request(app)
      .post('/auth/register')
      .send({ email: 'dupe@example.com', password: 'password123' });

    expect(duplicate.status).toBe(409);
  });

  it('schützt /me und erlaubt Profil-Update nach Login', async () => {
    const { body: registerBody } = await request(app)
      .post('/auth/register')
      .send({ email: 'profile@example.com', password: 'password123', displayName: 'Initial' });

    const token = registerBody.token as string;

    const meResponse = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.user.displayName).toBe('Initial');

    const updateResponse = await request(app)
      .patch('/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ displayName: 'Updated', avatarUrl: 'https://example.com/avatar.png' });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.user.displayName).toBe('Updated');
    expect(updateResponse.body.user.avatarUrl).toBe('https://example.com/avatar.png');
  });
});
