import { describe, it, expect } from 'vitest';
import { handleEvent } from '../src/index';
import { BaseKafkaEvent, BookingCreatedEventPayload, PaymentCompletedEventPayload } from 'shared-types';

describe('Notification Worker Tests', () => {
  it('should process BOOKING_CREATED event', () => {
    const event: BaseKafkaEvent<BookingCreatedEventPayload> = {
      eventId: 'evt_1',
      eventType: 'BOOKING_CREATED',
      timestamp: new Date().toISOString(),
      traceId: 'trace-999',
      payload: {
        bookingId: 'book_abc',
        userId: 'user_123',
        scheduleId: 'sched_1',
        seatNumbers: ['A1', 'A2'],
        amount: 30.0
      }
    };

    const res = handleEvent(event);
    expect(res).toBe('Booking created successfully for user user_123');
  });

  it('should process PAYMENT_COMPLETED event', () => {
    const event: BaseKafkaEvent<PaymentCompletedEventPayload> = {
      eventId: 'evt_2',
      eventType: 'PAYMENT_COMPLETED',
      timestamp: new Date().toISOString(),
      traceId: 'trace-888',
      payload: {
        paymentId: 'pay_xyz',
        bookingId: 'book_abc',
        userId: 'user_123',
        amount: 30.0,
        transactionId: 'tx_555'
      }
    };

    const res = handleEvent(event);
    expect(res).toBe('Payment transaction tx_555 confirmed for booking book_abc');
  });
});
