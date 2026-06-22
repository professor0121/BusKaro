import { Ticket, QRPayload } from 'shared-types';
import { TicketModel } from '../models/ticketModel';

export class TicketService {
  static async generateTicket(
    bookingId: string,
    userId: string,
    seatNumber: string,
    scheduleId: string
  ): Promise<Ticket> {
    const ticketId = `tkt_${Math.random().toString(36).substring(2, 11)}`;
    const qrPayload: QRPayload = {
      ticketId,
      bookingId,
      userId,
      seatNumber,
      scheduleId,
      timestamp: Date.now()
    };

    const ticket: Ticket = {
      id: ticketId,
      bookingId,
      userId,
      passengerName: 'Passenger Name',
      seatNumber,
      scheduleId,
      qrCodeData: JSON.stringify(qrPayload),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await TicketModel.create(ticket);
    return ticket;
  }

  static async validateQR(qrCodeData: string): Promise<QRPayload> {
    try {
      const decoded: QRPayload = JSON.parse(qrCodeData);
      if (!decoded.ticketId || !decoded.bookingId) {
        throw new Error();
      }
      return decoded;
    } catch {
      throw new Error('Invalid QR payload data');
    }
  }
}

