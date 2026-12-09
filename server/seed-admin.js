import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { pool } from './db.js';

const { ADMIN_NAME = 'Shop Admin', ADMIN_EMAIL = 'admin@shop.com', ADMIN_PASSWORD = 'admin123' } = process.env;
const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
await pool.query(
  `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'admin')
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
  [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]);
console.log(`Admin ready: ${ADMIN_EMAIL}`);
await pool.end();
