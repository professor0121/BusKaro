import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const validToken = jwt.sign({ userId: 'usr_test123', email: 'test@example.com', role: 'USER' }, JWT_SECRET);

describe('Payment Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  it('should return 200 and payment details for valid charge request', async () => {
    const res = await request(app)
      .post('/api/v1/payment/charge')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ bookingId: 'book_123', amount: 30.0, method: 'UPI' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.status).toBe('COMPLETED');
    expect(res.body.data.transactionId).toBeDefined();
  });
});
