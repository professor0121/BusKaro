import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const validToken = jwt.sign({ userId: 'usr_test123', email: 'test@example.com', role: 'USER' }, JWT_SECRET);

describe('Booking Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  it('should return 401 Unauthorized if no JWT token for /lock', async () => {
    const res = await request(app)
      .post('/api/v1/booking/lock')
      .send({ scheduleId: 'sched_1', seatNumber: 'A1' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should successfully acquire a seat lock with valid token', async () => {
    const res = await request(app)
      .post('/api/v1/booking/lock')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ scheduleId: 'sched_1', seatNumber: 'A1' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.seatNumber).toBe('A1');
    expect(res.body.data.lockedBy).toBe('usr_test123');
  });

  it('should fail if seat lock is requested by another user (Redis-first check)', async () => {
    const anotherUserToken = jwt.sign({ userId: 'usr_test456', email: 'test2@example.com', role: 'USER' }, JWT_SECRET);
    const res = await request(app)
      .post('/api/v1/booking/lock')
      .set('Authorization', `Bearer ${anotherUserToken}`)
      .send({ scheduleId: 'sched_1', seatNumber: 'A1' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('SEAT_ALREADY_LOCKED');
  });

  it('should confirm booking when the lock is active', async () => {
    const res = await request(app)
      .post('/api/v1/booking/confirm')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ bookingId: 'book_1', scheduleId: 'sched_1', seatNumbers: ['A1'] });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('CONFIRMED');
  });

  it('should fail to lock if seat is already booked (Postgres-second check)', async () => {
    const anotherUserToken = jwt.sign({ userId: 'usr_test456', email: 'test2@example.com', role: 'USER' }, JWT_SECRET);
    const res = await request(app)
      .post('/api/v1/booking/lock')
      .set('Authorization', `Bearer ${anotherUserToken}`)
      .send({ scheduleId: 'sched_1', seatNumber: 'A1' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('SEAT_ALREADY_BOOKED');
  });
});
