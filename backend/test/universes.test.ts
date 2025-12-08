import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}@example.com`;
}

describe('Universe map access control', () => {
  it('requires membership before exposing map data', async () => {
    const creatorEmail = uniqueEmail('creator');
    const joinerEmail = uniqueEmail('joiner');

    const { body: creator } = await request(app)
      .post('/auth/register')
      .send({ email: creatorEmail, password: 'supersecret', displayName: 'Creator' });

    const { body: universeResponse } = await request(app)
      .post('/universes')
      .set('Authorization', `Bearer ${creator.token}`)
      .send({ name: `Test Universe ${Date.now()}`, speed: 'normal' });

    const universeId = universeResponse.universe.id as string;

    const { body: joiner } = await request(app)
      .post('/auth/register')
      .send({ email: joinerEmail, password: 'password123', displayName: 'Joiner' });

    const unauthorised = await request(app)
      .get(`/universes/${universeId}/map`)
      .set('Authorization', `Bearer ${joiner.token}`);

    expect(unauthorised.status).toBe(404);
    expect(unauthorised.body.error).toBe('Not a member of this universe');

    const joinResponse = await request(app)
      .post(`/universes/${universeId}/join`)
      .set('Authorization', `Bearer ${joiner.token}`);

    expect(joinResponse.status).toBe(201);

    const authorised = await request(app)
      .get(`/universes/${universeId}/map`)
      .set('Authorization', `Bearer ${joiner.token}`)
      .query({ minX: 0, maxX: 10, minY: 0, maxY: 10 });

    expect(authorised.status).toBe(200);
    expect(authorised.body).toHaveProperty('viewport');
    expect(authorised.body).toHaveProperty('islands');
  });
});
