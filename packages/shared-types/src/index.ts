// --- User & Auth Domains ---
export type UserRole = 'USER' | 'ADMIN' | 'CONDUCTOR';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
}

// --- Booking Domain ---
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'FAILED';

export interface SeatLock {
  seatNumber: string;
  scheduleId: string;
  lockedBy: string;
  lockedAt: string; // ISO String
  expiresAt: string; // ISO String
}

export interface Booking {
  id: string;
  userId: string;
  scheduleId: string;
  seatNumbers: string[];
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

// --- Payment Domain ---
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'CARD' | 'UPI' | 'NET_BANKING' | 'WALLET';

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string;
  createdAt: string;
  updatedAt: string;
}

// --- Ticketing / QR Domain ---
export type TicketStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED';

export interface Ticket {
  id: string;
  bookingId: string;
  userId: string;
  passengerName: string;
  seatNumber: string;
  scheduleId: string;
  qrCodeData: string; // Serialized token / JSON structure
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QRPayload {
  ticketId: string;
  bookingId: string;
  userId: string;
  seatNumber: string;
  scheduleId: string;
  timestamp: number;
}

// --- Tracking Domain ---
export interface LocationUpdate {
  busId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
}

// --- Notification Domain ---
export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH';

export interface NotificationPayload {
  recipient: string;
  channel: NotificationChannel;
  title: string;
  body: string;
}

// --- API Standard Response Shapes ---
export interface ApiResponseSuccess<T> {
  success: true;
  data: T;
}

export interface ApiResponseError {
  success: false;
  errorCode: string;
  message: string;
  traceId: string;
}

export type ApiResponse<T> = ApiResponseSuccess<T> | ApiResponseError;

// --- Kafka Event Contracts ---
export interface BaseKafkaEvent<T> {
  eventId: string;
  eventType: string;
  timestamp: string;
  traceId: string; // Tracing request/flow across services
  payload: T;
}

export interface SeatLockedEventPayload {
  scheduleId: string;
  seatNumbers: string[];
  userId: string;
  expiresAt: string;
}

export interface BookingCreatedEventPayload {
  bookingId: string;
  userId: string;
  scheduleId: string;
  seatNumbers: string[];
  amount: number;
}

export interface PaymentCompletedEventPayload {
  paymentId: string;
  bookingId: string;
  userId: string;
  amount: number;
  transactionId: string;
}

export interface TicketGeneratedEventPayload {
  ticketIds: string[];
  bookingId: string;
  userId: string;
  scheduleId: string;
  seatNumbers: string[];
}
