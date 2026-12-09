import { Router } from 'express';
import { pool } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
const r = Router();
r.use(authenticate);
const admin = requireRole('admin');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

r.get('/', wrap(async (req, res) => {
  const q = `%${req.query.search || ''}%`;
  const { rows } = await pool.query(
    'SELECT * FROM products WHERE name ILIKE $1 OR sku ILIKE $1 ORDER BY name', [q]);
  res.json(rows);
}));

r.post('/', admin, wrap(async (req, res) => {
  const { name, sku, category, price, stock, low_stock_threshold } = req.body;
  if (!name || !sku || price == null) return res.status(400).json({ error: 'Name, SKU and price are required.' });
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, category, price, stock, low_stock_threshold)
     VALUES ($1,$2,COALESCE($3,'General'),$4,COALESCE($5,0),COALESCE($6,5)) RETURNING *`,
    [name, sku, category, price, stock, low_stock_threshold]);
  res.status(201).json(rows[0]);
}));

r.put('/:id', admin, wrap(async (req, res) => {
  const { name, sku, category, price, stock, low_stock_threshold } = req.body;
  const { rows } = await pool.query(
    `UPDATE products SET name=$1, sku=$2, category=$3, price=$4, stock=$5, low_stock_threshold=$6
     WHERE id=$7 RETURNING *`,
    [name, sku, category, price, stock, low_stock_threshold, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
  res.json(rows[0]);
}));

r.delete('/:id', admin, wrap(async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id=$1', [req.params.id]);
    res.status(204).end();
  } catch (e) {
    if (e.code === '23503') return res.status(409).json({ error: 'This product is in existing orders and cannot be deleted.' });
    throw e;
  }
}));

export default r;
