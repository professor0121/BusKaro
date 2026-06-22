import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const validToken = jwt.sign({ userId: 'usr_test', email: 'test@example.com', role: 'USER' }, JWT_SECRET);

describe('Notification Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  it('should send notification successfully with valid parameters', async () => {
    const res = await request(app)
      .post('/api/v1/notification/send')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        recipient: 'user@example.com',
        channel: 'EMAIL',
        title: 'Booking Confirmed',
        body: 'Your ticket is ready.'
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.status).toBe('SENT');
  });
});
