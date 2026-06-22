import { LocationUpdate } from 'shared-types';

const locations: Map<string, LocationUpdate> = new Map();

export class TrackingService {
  static async updateLocation(
    busId: string,
    latitude: number,
    longitude: number,
    speed: number,
    heading: number
  ): Promise<LocationUpdate> {
    const update: LocationUpdate = {
      busId,
      latitude,
      longitude,
      speed,
      heading,
      timestamp: new Date().toISOString()
    };
    locations.set(busId, update);
    return update;
  }

  static async getLocation(busId: string): Promise<LocationUpdate | null> {
    return locations.get(busId) || null;
  }
}
