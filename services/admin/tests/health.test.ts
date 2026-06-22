import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const adminToken = jwt.sign({ userId: 'usr_admin', email: 'admin@example.com', role: 'ADMIN' }, JWT_SECRET);
const userToken = jwt.sign({ userId: 'usr_user', email: 'user@example.com', role: 'USER' }, JWT_SECRET);

describe('Admin Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  it('should deny access to dashboard for a regular user', async () => {
    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('FORBIDDEN');
  });

  it('should allow access to dashboard for an admin user', async () => {
    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bookingsCount).toBe(1420);
  });
});
