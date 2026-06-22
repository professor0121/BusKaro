import { NotificationPayload } from 'shared-types';

export class NotificationService {
  static async sendNotification(
    payload: NotificationPayload
  ): Promise<{ id: string; status: string }> {
    return {
      id: `ntf_${Math.random().toString(36).substring(2, 11)}`,
      status: 'SENT'
    };
  }
}
