export class AdminService {
  static async getDashboardStats(): Promise<{ bookingsCount: number; activeBuses: number; revenue: number }> {
    return {
      bookingsCount: 1420,
      activeBuses: 24,
      revenue: 21300
    };
  }
}
