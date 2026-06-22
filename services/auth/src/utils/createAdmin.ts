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
const password = process.argv[3];

if (!email || !password) {
  console.error('Error: Please provide both the email and password.');
  console.info('Usage: npm run admin:create <email> <password>');
  process.exit(1);
}

async function run() {
  try {
    console.log(`Checking user with email "${email}"...`);

    // Ensure pgcrypto extension is active
    await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    // Check if user already exists in auth.users
    const checkUser = await pool.query('SELECT id FROM auth.users WHERE email = $1', [email]);
    let userId: string;

    if (checkUser.rows.length > 0) {
      userId = checkUser.rows[0].id;
      console.log(`User already exists in auth.users. Updating password and promoting to ADMIN...`);
      await pool.query(
        `UPDATE auth.users 
         SET encrypted_password = crypt($2, gen_salt('bf', 10)),
             raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "ADMIN"}'::jsonb,
             email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
             updated_at = NOW()
         WHERE id = $1`,
        [userId, password]
      );
    } else {
      console.log(`Creating new user "${email}" in auth.users...`);
      const insertResult = await pool.query(
        `INSERT INTO auth.users (
          instance_id,
          id,
          aud,
          role,
          email,
          encrypted_password,
          email_confirmed_at,
          raw_app_meta_data,
          raw_user_meta_data,
          created_at,
          updated_at,
          confirmation_token,
          email_change,
          email_change_token_new,
          recovery_token
        ) VALUES (
          '00000000-0000-0000-0000-000000000000',
          gen_random_uuid(),
          'authenticated',
          'authenticated',
          $1,
          crypt($2, gen_salt('bf', 10)),
          NOW(),
          '{"provider": "email", "providers": ["email"]}'::jsonb,
          '{"role": "ADMIN"}'::jsonb,
          NOW(),
          NOW(),
          '',
          '',
          '',
          ''
        ) RETURNING id`,
        [email, password]
      );
      userId = insertResult.rows[0].id;
    }

    // Update public users profile schema
    await pool.query(
      `INSERT INTO public.users (id, email, role, name, updated_at) 
       VALUES ($1, $2, 'ADMIN', '', CURRENT_TIMESTAMP) 
       ON CONFLICT (id) DO UPDATE SET role = 'ADMIN', updated_at = CURRENT_TIMESTAMP`,
      [userId, email]
    );

    console.log(`Successfully created/promoted user "${email}" as ADMIN!`);
  } catch (error) {
    console.error('Failed to create/promote admin user:', error);
  } finally {
    await pool.end();
  }
}

run();
