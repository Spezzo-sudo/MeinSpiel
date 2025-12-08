import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('GET /health', () => {
  it('liefert Statusinformationen', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body).toHaveProperty('timestamp');
  });

  it('setzt eine X-Request-Id wenn keine vorhanden ist', async () => {
    const response = await request(app).get('/health');

    expect(response.header['x-request-id']).toBeDefined();
    expect(response.header['x-request-id']).not.toHaveLength(0);
  });

  it('übernimmt eine vorhandene X-Request-Id aus dem Request', async () => {
    const requestId = 'test-request-id';

    const response = await request(app).get('/health').set('X-Request-Id', requestId);

    expect(response.header['x-request-id']).toBe(requestId);
  });
});
