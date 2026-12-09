import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

r.post('/login', wrap(async (req, res) => {
  const { email = '', password = '' } = req.body;
  const { rows: [u] } = await pool.query('SELECT * FROM users WHERE email=$1', [email.trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    return res.status(401).json({ error: 'Incorrect email or password.' });
  const user = { id: u.id, name: u.name, email: u.email, role: u.role };
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user });
}));

r.get('/me', authenticate, (req, res) => {
  const { id, name, email, role } = req.user;
  res.json({ id, name, email, role });
});

// ---- user management (admin only) ----
r.get('/users', authenticate, requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at');
  res.json(rows);
}));

r.post('/users', authenticate, requireRole('admin'), wrap(async (req, res) => {
  const { name, email, password, role = 'staff' } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (!['admin', 'staff'].includes(role)) return res.status(400).json({ error: 'Role must be admin or staff.' });
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id, name, email, role, created_at',
    [name, email.trim().toLowerCase(), hash, role]);
  res.status(201).json(rows[0]);
}));

r.delete('/users/:id', authenticate, requireRole('admin'), wrap(async (req, res) => {
  if (+req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account.' });
  await pool.query('DELETE FROM users WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

export default r;
