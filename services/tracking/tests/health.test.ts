import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const conductorToken = jwt.sign({ userId: 'usr_cond', email: 'cond@example.com', role: 'CONDUCTOR' }, JWT_SECRET);
const userToken = jwt.sign({ userId: 'usr_user', email: 'user@example.com', role: 'USER' }, JWT_SECRET);

describe('Tracking Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  it('should reject location updates from a regular user', async () => {
    const res = await request(app)
      .post('/api/v1/tracking/update')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ busId: 'bus_12', latitude: 12.9716, longitude: 77.5946 });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should accept location updates from a conductor', async () => {
    const res = await request(app)
      .post('/api/v1/tracking/update')
      .set('Authorization', `Bearer ${conductorToken}`)
      .send({ busId: 'bus_12', latitude: 12.9716, longitude: 77.5946, speed: 45.5, heading: 90 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.busId).toBe('bus_12');
  });

  it('should allow public lookup of the location', async () => {
    const res = await request(app)
      .get('/api/v1/tracking/location')
      .query({ busId: 'bus_12' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.latitude).toBe(12.9716);
  });
});
