import { logger } from './utils/logger';
import { BaseKafkaEvent, BookingCreatedEventPayload, PaymentCompletedEventPayload } from 'shared-types';

logger.info('Notification worker started and waiting for Kafka events...');

/**
 * Handle events dispatched from Kafka
 */
export const handleEvent = (event: BaseKafkaEvent<any>): string => {
  const { eventType, traceId, payload } = event;
  
  logger.info({ eventType, traceId }, `Received Kafka event: ${eventType}`);

  if (eventType === 'BOOKING_CREATED') {
    const bookingPayload = payload as BookingCreatedEventPayload;
    const msg = `Booking created successfully for user ${bookingPayload.userId}`;
    logger.info(
      { traceId, bookingId: bookingPayload.bookingId },
      `[EMAIL SENT] recipient: user_${bookingPayload.userId}@example.com, body: ${msg}`
    );
    return msg;
  } else if (eventType === 'PAYMENT_COMPLETED') {
    const paymentPayload = payload as PaymentCompletedEventPayload;
    const msg = `Payment transaction ${paymentPayload.transactionId} confirmed for booking ${paymentPayload.bookingId}`;
    logger.info(
      { traceId, paymentId: paymentPayload.paymentId },
      `[SMS SENT] recipient: phone_${paymentPayload.userId}, body: ${msg}`
    );
    return msg;
  }
  
  return 'UNHANDLED_EVENT';
};
