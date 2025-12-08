import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

async function registerAndLogin(email: string) {
  const response = await request(app)
    .post('/auth/register')
    .send({ email, password: 'password123', displayName: email.split('@')[0] });
  return response.body.token as string;
}

describe('Lobby-API', () => {
  it('erstellt und listet eine Lobby', async () => {
    const hostToken = await registerAndLogin('host@example.com');

    const createResponse = await request(app)
      .post('/lobbies')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Test-Lobby', maxPlayers: 3 });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.lobby.name).toBe('Test-Lobby');

    const listResponse = await request(app)
      .get('/lobbies')
      .set('Authorization', `Bearer ${hostToken}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.lobbies.length).toBe(1);
  });

  it('ermöglicht Join und Start durch den Host', async () => {
    const hostToken = await registerAndLogin('host2@example.com');
    const memberToken = await registerAndLogin('member@example.com');

    const { body: created } = await request(app)
      .post('/lobbies')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Koop', maxPlayers: 2 });

    expect(created).toHaveProperty('lobby');

    expect(created.lobby).toBeDefined();

    const joinResponse = await request(app)
      .post(`/lobbies/${created.lobby.id}/join`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(joinResponse.status).toBe(200);
    expect(joinResponse.body.lobby.members.length).toBe(2);

    const startResponse = await request(app)
      .post(`/lobbies/${created.lobby.id}/start`)
      .set('Authorization', `Bearer ${hostToken}`);

    expect(startResponse.status).toBe(200);
    expect(startResponse.body.lobby.status).toBe('started');
    expect(startResponse.body.lobby.mapSeed).toBeTruthy();
  });

  it('übergibt Host-Rolle beim Verlassen', async () => {
    const hostToken = await registerAndLogin('host3@example.com');
    const memberToken = await registerAndLogin('member2@example.com');

    const { body: created } = await request(app)
      .post('/lobbies')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Wechsel', maxPlayers: 3 });

    await request(app)
      .post(`/lobbies/${created.lobby.id}/join`)
      .set('Authorization', `Bearer ${memberToken}`);

    const leaveResponse = await request(app)
      .post(`/lobbies/${created.lobby.id}/leave`)
      .set('Authorization', `Bearer ${hostToken}`);

    expect(leaveResponse.status).toBe(200);
    expect(leaveResponse.body.lobby.hostId).toBe(leaveResponse.body.lobby.members[0].userId);
  });
});
