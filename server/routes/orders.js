import { Router } from 'express';
import { pool } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
const r = Router();
r.use(authenticate);
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

r.get('/', wrap(async (req, res) => {
  const { rows } = await pool.query(`
    SELECT o.*, u.name AS staff_name, COALESCE(json_agg(json_build_object(
      'product_id', i.product_id, 'name', p.name, 'quantity', i.quantity, 'unit_price', i.unit_price
    )) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
    FROM orders o
    LEFT JOIN order_items i ON i.order_id = o.id
    LEFT JOIN products p ON p.id = i.product_id
    LEFT JOIN users u ON u.id = o.created_by
    WHERE ($1::int IS NULL OR o.created_by = $1)
    GROUP BY o.id, u.name ORDER BY o.created_at DESC`,
    [req.user.role === 'admin' ? null : req.user.id]);
  res.json(rows);
}));

// Create order: validates stock, decrements it, all in one transaction
r.post('/', wrap(async (req, res) => {
  const { customer_name, customer_phone, items } = req.body;
  if (!customer_name || !Array.isArray(items) || !items.length)
    return res.status(400).json({ error: 'Customer name and at least one item are required.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [order] } = await client.query(
      'INSERT INTO orders (customer_name, customer_phone, created_by) VALUES ($1,$2,$3) RETURNING *',
      [customer_name, customer_phone || null, req.user.id]);
    let total = 0;
    for (const { product_id, quantity } of items) {
      const { rows: [p] } = await client.query(
        'SELECT * FROM products WHERE id=$1 FOR UPDATE', [product_id]);
      if (!p) throw Object.assign(new Error('Product not found.'), { status: 404 });
      if (!(quantity > 0) || p.stock < quantity)
        throw Object.assign(new Error(`Not enough stock for ${p.name} (${p.stock} left).`), { status: 400 });
      await client.query('UPDATE products SET stock = stock - $1 WHERE id=$2', [quantity, p.id]);
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1,$2,$3,$4)',
        [order.id, p.id, quantity, p.price]);
      total += Number(p.price) * quantity;
    }
    const { rows: [done] } = await client.query(
      'UPDATE orders SET total=$1 WHERE id=$2 RETURNING *', [total.toFixed(2), order.id]);
    await client.query('COMMIT');
    res.status(201).json(done);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

// Update status; cancelling returns stock to inventory
r.patch('/:id/status', requireRole('admin'), wrap(async (req, res) => {
  const { status } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [o] } = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!o) throw Object.assign(new Error('Order not found.'), { status: 404 });
    if (o.status === 'cancelled') throw Object.assign(new Error('Cancelled orders cannot be changed.'), { status: 400 });
    if (status === 'cancelled') {
      await client.query(`UPDATE products p SET stock = p.stock + i.quantity
                          FROM order_items i WHERE i.order_id=$1 AND i.product_id=p.id`, [o.id]);
    }
    const { rows: [u] } = await client.query(
      'UPDATE orders SET status=$1 WHERE id=$2 RETURNING *', [status, o.id]);
    await client.query('COMMIT');
    res.json(u);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

export default r;
