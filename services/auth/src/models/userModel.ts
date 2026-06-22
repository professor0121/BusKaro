import { db } from '../utils/db';
import { User, UserRole } from 'shared-types';

export class UserModel {
  static async getByEmail(email: string): Promise<User | null> {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role as UserRole,
      name: row.name || ''
    };
  }

  static async create(id: string, email: string, role: UserRole, name?: string): Promise<User> {
    const result = await db.query(
      'INSERT INTO users (id, email, role, name, updated_at) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, role = EXCLUDED.role, name = EXCLUDED.name RETURNING *',
      [id, email, role, name || '']
    );
    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role as UserRole,
      name: row.name || ''
    };
  }
}
