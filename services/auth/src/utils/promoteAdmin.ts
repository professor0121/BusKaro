import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL environment variable is not defined.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: process.env.DATABASE_SSL === 'true' || connectionString.includes('supabase.co') || connectionString.includes('supabase.com')
    ? { rejectUnauthorized: false }
    : undefined
});

const email = process.argv[2];

if (!email) {
  console.error('Error: Please provide the email of the user to promote.');
  console.info('Usage: npm run admin:promote <email>');
  process.exit(1);
}

async function run() {
  try {
    console.log(`Promoting email "${email}" to ADMIN...`);

    // 1. Update Supabase auth schema user metadata
    const authResult = await pool.query(
      `UPDATE auth.users 
       SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "ADMIN"}'::jsonb 
       WHERE email = $1 
       RETURNING id`,
      [email]
    );

    if (authResult.rows.length === 0) {
      console.error(`Error: User with email "${email}" not found in auth.users.`);
      console.info('Please make sure you have signed up this user through the web interface first.');
      process.exit(1);
    }

    const userId = authResult.rows[0].id;

    // 2. Update public users schema
    await pool.query(
      `INSERT INTO public.users (id, email, role, name, updated_at) 
       VALUES ($1, $2, 'ADMIN', '', CURRENT_TIMESTAMP) 
       ON CONFLICT (id) DO UPDATE SET role = 'ADMIN', updated_at = CURRENT_TIMESTAMP`,
      [userId, email]
    );

    console.log(`Successfully promoted "${email}" to ADMIN role!`);
  } catch (error) {
    console.error('Failed to promote user:', error);
  } finally {
    await pool.end();
  }
}

run();
