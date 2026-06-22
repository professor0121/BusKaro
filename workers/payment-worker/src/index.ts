import { logger } from './utils/logger';
import { BaseKafkaEvent, BookingCreatedEventPayload } from 'shared-types';

logger.info('Payment worker started and waiting for Kafka events...');

/**
 * Handle events dispatched from Kafka
 */
export const handleEvent = (event: BaseKafkaEvent<any>): string => {
  const { eventType, traceId, payload } = event;

  logger.info({ eventType, traceId }, `Received Kafka event: ${eventType}`);

  if (eventType === 'BOOKING_CREATED') {
    const bookingPayload = payload as BookingCreatedEventPayload;
    const msg = `Captured charge of $${bookingPayload.amount} for booking ${bookingPayload.bookingId}`;
    logger.info(
      { traceId, bookingId: bookingPayload.bookingId, amount: bookingPayload.amount },
      `[PAYMENT CAPTURED] ${msg}`
    );
    return msg;
  }

  return 'UNHANDLED_EVENT';
};
