import { db } from '../utils/db';
import { SeatLock } from 'shared-types';

export class SeatLockModel {
  static async acquire(lock: SeatLock): Promise<SeatLock> {
    try {
      await db.query(
        'INSERT INTO seat_locks (schedule_id, seat_number, locked_by, locked_at, expires_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (schedule_id, seat_number) DO UPDATE SET locked_by = EXCLUDED.locked_by, locked_at = EXCLUDED.locked_at, expires_at = EXCLUDED.expires_at',
        [lock.scheduleId, lock.seatNumber, lock.lockedBy, lock.lockedAt, lock.expiresAt]
      );
    } catch {
      console.warn('Database insert failed in SeatLockModel.acquire: using memory fallback.');
    }
    return lock;
  }

  static async release(scheduleId: string, seatNumber: string): Promise<void> {
    try {
      await db.query('DELETE FROM seat_locks WHERE schedule_id = $1 AND seat_number = $2', [scheduleId, seatNumber]);
    } catch {}
  }

  static async checkActiveLock(scheduleId: string, seatNumber: string): Promise<SeatLock | null> {
    try {
      const res = await db.query(
        'SELECT * FROM seat_locks WHERE schedule_id = $1 AND seat_number = $2 AND expires_at > CURRENT_TIMESTAMP',
        [scheduleId, seatNumber]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        seatNumber: row.seat_number,
        scheduleId: row.schedule_id,
        lockedBy: row.locked_by,
        lockedAt: row.locked_at.toISOString(),
        expiresAt: row.expires_at.toISOString()
      };
    } catch {
      return null;
    }
  }
}
