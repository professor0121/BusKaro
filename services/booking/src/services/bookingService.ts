import { AppError } from '../utils/errors';
import { Booking, SeatLock } from 'shared-types';
import { BookingModel } from '../models/bookingModel';
import { SeatLockModel } from '../models/seatLockModel';

// In-memory fallback caches (survives if local Postgres is offline in dev)
const redisLockCache: Map<string, { userId: string; expiresAt: string }> = new Map(); // key: "lock:scheduleId:seatNumber"
const postgresBookingDb: Map<string, Booking> = new Map(); // key: bookingId
const postgresSeatDb: Map<string, { scheduleId: string; seatNumber: string; status: string }> = new Map(); // key: scheduleId:seatNumber

export class BookingService {
  /**
   * Acquire a seat lock. Redis-first, Postgres-second.
   */
  static async lockSeat(scheduleId: string, seatNumber: string, userId: string): Promise<SeatLock> {
    const lockKey = `lock:${scheduleId}:${seatNumber}`;
    const now = new Date();

    // 1. REDIS LOCK CHECK (In-memory Cache First)
    const existingLock = redisLockCache.get(lockKey);
    if (existingLock) {
      const expiresAt = new Date(existingLock.expiresAt);
      if (expiresAt > now && existingLock.userId !== userId) {
        throw new AppError(400, 'SEAT_ALREADY_LOCKED', `Seat ${seatNumber} is currently held by another user.`);
      }
    }

    // 2. POSTGRES STATUS CHECK (Database Second)
    // Check bookings table
    const dbSeatBooked = await BookingModel.isSeatConfirmed(scheduleId, seatNumber);
    if (dbSeatBooked) {
      throw new AppError(400, 'SEAT_ALREADY_BOOKED', `Seat ${seatNumber} is already booked.`);
    }

    // Check Postgres active locks table
    const dbActiveLock = await SeatLockModel.checkActiveLock(scheduleId, seatNumber);
    if (dbActiveLock && dbActiveLock.lockedBy !== userId) {
      throw new AppError(400, 'SEAT_ALREADY_LOCKED', `Seat ${seatNumber} is currently held by another user.`);
    }

    // Fallback status check
    const pgKey = `${scheduleId}:${seatNumber}`;
    const pgSeat = postgresSeatDb.get(pgKey);
    if (pgSeat && pgSeat.status === 'CONFIRMED') {
      throw new AppError(400, 'SEAT_ALREADY_BOOKED', `Seat ${seatNumber} is already booked.`);
    }

    // 3. SET REDIS LOCK (Redis-first)
    const lockDurationMs = 5 * 60 * 1000; // 5 minute lock duration
    const expiresAt = new Date(now.getTime() + lockDurationMs);
    
    redisLockCache.set(lockKey, {
      userId,
      expiresAt: expiresAt.toISOString()
    });

    const newLock: SeatLock = {
      seatNumber,
      scheduleId,
      lockedBy: userId,
      lockedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString()
    };

    // Set lock in Postgres second
    await SeatLockModel.acquire(newLock);

    return newLock;
  }

  /**
   * Confirm booking. Checks seat lock in Redis first.
   */
  static async confirmBooking(
    bookingId: string,
    userId: string,
    scheduleId: string,
    seatNumbers: string[]
  ): Promise<Booking> {
    const now = new Date();

    // Check lock in Redis for all seats
    for (const seatNumber of seatNumbers) {
      const lockKey = `lock:${scheduleId}:${seatNumber}`;
      const existingLock = redisLockCache.get(lockKey);
      
      if (!existingLock) {
        throw new AppError(400, 'LOCK_EXPIRED', `Lock for seat ${seatNumber} has expired. Please re-lock the seat.`);
      }
      
      const expiresAt = new Date(existingLock.expiresAt);
      if (expiresAt < now) {
        throw new AppError(400, 'LOCK_EXPIRED', `Lock for seat ${seatNumber} has expired. Please re-lock the seat.`);
      }

      if (existingLock.userId !== userId) {
        throw new AppError(400, 'UNAUTHORIZED_CONFIRMATION', `Seat ${seatNumber} is locked by another user.`);
      }
    }

    // Confirm booking
    const booking: Booking = {
      id: bookingId,
      userId,
      scheduleId,
      seatNumbers,
      totalPrice: seatNumbers.length * 15.0, // Mock price $15 per seat
      status: 'CONFIRMED',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    // Postgres DB Writes
    await BookingModel.create(booking);

    // Save fallback memory state
    postgresBookingDb.set(bookingId, booking);

    // Save seat status in Postgres DB and release Redis locks
    for (const seatNumber of seatNumbers) {
      postgresSeatDb.set(`${scheduleId}:${seatNumber}`, {
        scheduleId,
        seatNumber,
        status: 'CONFIRMED'
      });
      // Release locks in Postgres
      await SeatLockModel.release(scheduleId, seatNumber);
      // Clear Redis lock key after booking confirmation
      redisLockCache.delete(`lock:${scheduleId}:${seatNumber}`);
    }

    return booking;
  }
}
