import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const userToken = jwt.sign({ userId: 'usr_1', email: 'user@example.com', role: 'USER' }, JWT_SECRET);
const conductorToken = jwt.sign({ userId: 'usr_2', email: 'conductor@example.com', role: 'CONDUCTOR' }, JWT_SECRET);

describe('Ticket Service Tests', () => {
  it('should return 200 OK for /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OK');
  });

  let qrCodeData: string;

  it('should allow user to generate a ticket', async () => {
    const res = await request(app)
      .post('/api/v1/ticket/generate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bookingId: 'book_123', seatNumber: '12', scheduleId: 'sched_55' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.qrCodeData).toBeDefined();
    qrCodeData = res.body.data.qrCodeData;
  });

  it('should forbid a regular user from validating the ticket', async () => {
    const res = await request(app)
      .post('/api/v1/ticket/validate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ qrCodeData });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('FORBIDDEN');
  });

  it('should allow a conductor to validate the ticket', async () => {
    const res = await request(app)
      .post('/api/v1/ticket/validate')
      .set('Authorization', `Bearer ${conductorToken}`)
      .send({ qrCodeData });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.ticket.ticketId).toBeDefined();
  });
});
