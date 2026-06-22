import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environmental variables from service .env file
dotenv.config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL environment variable is not defined in services/auth/.env.');
  console.info('Please configure DATABASE_URL in services/auth/.env to point to your Supabase PostgreSQL connection string.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: process.env.DATABASE_SSL === 'true' || connectionString.includes('supabase.co') || connectionString.includes('supabase.com')
    ? { rejectUnauthorized: false }
    : undefined
});

const sqlPath = path.resolve(process.cwd(), '../../infra/db/init.sql');

async function run() {
  try {
    console.log(`Checking SQL init schema at: ${sqlPath}`);
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`SQL schema file not found at ${sqlPath}`);
    }
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('Connecting to database and running SQL init script...');
    await pool.query(sql);
    console.log('Database tables successfully initialized and seeded!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await pool.end();
  }
}

run();
