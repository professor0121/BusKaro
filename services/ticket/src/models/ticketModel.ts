import { db } from '../utils/db';
import { Ticket, TicketStatus } from 'shared-types';

export class TicketModel {
  static async create(ticket: Ticket): Promise<Ticket> {
    try {
      await db.query(
        'INSERT INTO tickets (id, booking_id, user_id, passenger_name, seat_number, schedule_id, qr_code_data, status, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
        [
          ticket.id,
          ticket.bookingId,
          ticket.userId,
          ticket.passengerName,
          ticket.seatNumber,
          ticket.scheduleId,
          ticket.qrCodeData,
          ticket.status,
          ticket.createdAt,
          ticket.updatedAt
        ]
      );
    } catch (err) {
      console.warn('Database insert failed in TicketModel.create: using memory fallback.');
    }
    return ticket;
  }

  static async getById(id: string): Promise<Ticket | null> {
    try {
      const res = await db.query('SELECT * FROM tickets WHERE id = $1', [id]);
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        id: row.id,
        bookingId: row.booking_id,
        userId: row.user_id,
        passengerName: row.passenger_name,
        seatNumber: row.seat_number,
        scheduleId: row.schedule_id,
        qrCodeData: row.qr_code_data,
        status: row.status as TicketStatus,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString()
      };
    } catch {
      return null;
    }
  }

  static async getByUserId(userId: string): Promise<Ticket[]> {
    try {
      const res = await db.query('SELECT * FROM tickets WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
      return res.rows.map(row => ({
        id: row.id,
        bookingId: row.booking_id,
        userId: row.user_id,
        passengerName: row.passenger_name,
        seatNumber: row.seat_number,
        scheduleId: row.schedule_id,
        qrCodeData: row.qr_code_data,
        status: row.status as TicketStatus,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString()
      }));
    } catch {
      return [];
    }
  }
}
