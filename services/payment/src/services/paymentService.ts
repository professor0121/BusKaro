import { Payment, PaymentMethod } from 'shared-types';
import { PaymentModel } from '../models/paymentModel';

export class PaymentService {
  static async processCharge(
    bookingId: string,
    userId: string,
    amount: number,
    method: PaymentMethod
  ): Promise<Payment> {
    const payment: Payment = {
      id: `pay_${Math.random().toString(36).substring(2, 11)}`,
      bookingId,
      userId,
      amount,
      currency: 'USD',
      method,
      status: 'COMPLETED',
      transactionId: `tx_${Math.random().toString(36).substring(2, 11)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await PaymentModel.create(payment);
    return payment;
  }
}

