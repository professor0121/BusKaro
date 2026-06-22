import { describe, it, expect } from 'vitest';
import { handleEvent } from '../src/index';
import { BaseKafkaEvent, BookingCreatedEventPayload } from 'shared-types';

describe('Payment Worker Tests', () => {
  it('should process BOOKING_CREATED event and execute mock charge capture', () => {
    const event: BaseKafkaEvent<BookingCreatedEventPayload> = {
      eventId: 'evt_101',
      eventType: 'BOOKING_CREATED',
      timestamp: new Date().toISOString(),
      traceId: 'trace-111',
      payload: {
        bookingId: 'book_99',
        userId: 'user_456',
        scheduleId: 'sched_3',
        seatNumbers: ['B1'],
        amount: 15.0
      }
    };

    const res = handleEvent(event);
    expect(res).toBe('Captured charge of $15 for booking book_99');
  });
});
