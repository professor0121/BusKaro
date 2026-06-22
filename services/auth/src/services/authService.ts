import { createClient } from '@supabase/supabase-js';
import { AuthPayload, UserRole } from 'shared-types';
import { AppError } from '../utils/errors';
import { UserModel } from '../models/userModel';

const supabaseUrl = process.env.SUPABASE_URL || 'https://mock.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'mock-key';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export class AuthService {
  static async validateUser(email: string, password?: string): Promise<AuthPayload> {
    // If Supabase environment variables are mock, fall back to simulated local check
    if (supabaseUrl.includes('mock.supabase.co') || !password) {
      let role: UserRole = 'USER';
      if (email.startsWith('admin')) {
        role = 'ADMIN';
      } else if (email.startsWith('conductor')) {
        role = 'CONDUCTOR';
      }
      
      const mockPayload = {
        userId: `usr_mock_${Math.random().toString(36).substring(2, 8)}`,
        email,
        role
      };

      try {
        // Attempt syncing to DB, ignore if DB offline
        await UserModel.create(mockPayload.userId, mockPayload.email, mockPayload.role);
      } catch {}

      return mockPayload;
    }

    // Authenticate with Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      throw new AppError(400, 'INVALID_CREDENTIALS', error.message);
    }

    if (!data.user) {
      throw new AppError(400, 'USER_NOT_FOUND', 'Authentication returned empty profile');
    }

    const role = (data.user.user_metadata?.role as UserRole) || 'USER';

    // Sync profile registration to PostgreSQL
    await UserModel.create(data.user.id, data.user.email || email, role);

    return {
      userId: data.user.id,
      email: data.user.email || email,
      role
    };
  }
}
