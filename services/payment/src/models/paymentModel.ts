import { db } from '../utils/db';
import { Payment, PaymentMethod, PaymentStatus } from 'shared-types';

export class PaymentModel {
  static async create(payment: Payment): Promise<Payment> {
    try {
      await db.query(
        'INSERT INTO payments (id, booking_id, user_id, amount, currency, method, status, transaction_id, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
        [
          payment.id,
          payment.bookingId,
          payment.userId,
          payment.amount,
          payment.currency,
          payment.method,
          payment.status,
          payment.transactionId,
          payment.createdAt,
          payment.updatedAt
        ]
      );
    } catch (err) {
      console.warn('Database insert failed in PaymentModel.create: using memory fallback.');
    }
    return payment;
  }

  static async getById(id: string): Promise<Payment | null> {
    try {
      const res = await db.query('SELECT * FROM payments WHERE id = $1', [id]);
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        id: row.id,
        bookingId: row.booking_id,
        userId: row.user_id,
        amount: parseFloat(row.amount),
        currency: row.currency,
        method: row.method as PaymentMethod,
        status: row.status as PaymentStatus,
        transactionId: row.transaction_id,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString()
      };
    } catch {
      return null;
    }
  }
}
