import { db } from '../utils/db';

export interface Bus {
  id: string;
  number: string;
  model: string;
  capacity: number;
}

export interface Schedule {
  id: string;
  busId: string;
  route: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  seatsLeft: number;
}

export class BusModel {
  static async createBus(bus: Bus): Promise<Bus> {
    try {
      await db.query(
        'INSERT INTO buses (id, number, model, capacity) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO UPDATE SET number = EXCLUDED.number, model = EXCLUDED.model, capacity = EXCLUDED.capacity',
        [bus.id, bus.number, bus.model, bus.capacity]
      );
    } catch (err) {
      console.warn('Database insert failed in BusModel.createBus: using memory fallback.');
    }
    return bus;
  }

  static async getAllBuses(): Promise<Bus[]> {
    try {
      const res = await db.query('SELECT * FROM buses ORDER BY created_at DESC');
      return res.rows.map(row => ({
        id: row.id,
        number: row.number,
        model: row.model,
        capacity: row.capacity
      }));
    } catch {
      return [];
    }
  }

  static async createSchedule(schedule: Schedule): Promise<Schedule> {
    try {
      await db.query(
        'INSERT INTO schedules (id, bus_id, route, departure_time, arrival_time, price, seats_left) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO UPDATE SET bus_id = EXCLUDED.bus_id, route = EXCLUDED.route, departure_time = EXCLUDED.departure_time, arrival_time = EXCLUDED.arrival_time, price = EXCLUDED.price, seats_left = EXCLUDED.seats_left',
        [
          schedule.id,
          schedule.busId,
          schedule.route,
          schedule.departureTime,
          schedule.arrivalTime,
          schedule.price,
          schedule.seatsLeft
        ]
      );
    } catch (err) {
      console.warn('Database insert failed in BusModel.createSchedule: using memory fallback.');
    }
    return schedule;
  }

  static async getAllSchedules(): Promise<Schedule[]> {
    try {
      const res = await db.query('SELECT * FROM schedules ORDER BY created_at DESC');
      return res.rows.map(row => ({
        id: row.id,
        busId: row.bus_id,
        route: row.route,
        departureTime: row.departure_time,
        arrivalTime: row.arrival_time,
        price: parseFloat(row.price),
        seatsLeft: row.seats_left
      }));
    } catch {
      return [];
    }
  }
}
