import { Router } from 'express';
import { pool } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(authenticate, requireRole('admin'));
const live = "o.status <> 'cancelled'";

r.get('/', async (_req, res, next) => {
  try {
    const [totals, daily, top, status, low] = await Promise.all([
      pool.query(`
        SELECT
          COALESCE(SUM(total) FILTER (WHERE created_at::date = CURRENT_DATE), 0) AS today,
          COALESCE(SUM(total) FILTER (WHERE date_trunc('month', created_at) = date_trunc('month', now())), 0) AS month,
          COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE) AS orders_today
        FROM orders o WHERE ${live}`),
      pool.query(`
        SELECT to_char(d, 'Mon DD') AS day, COALESCE(SUM(o.total), 0) AS revenue
        FROM generate_series(CURRENT_DATE - 13, CURRENT_DATE, interval '1 day') d
        LEFT JOIN orders o ON o.created_at::date = d::date AND ${live}
        GROUP BY d ORDER BY d`),
      pool.query(`
        SELECT p.name, SUM(i.quantity) AS units, SUM(i.quantity * i.unit_price) AS revenue
        FROM order_items i
        JOIN orders o ON o.id = i.order_id AND ${live} AND o.created_at >= now() - interval '30 days'
        JOIN products p ON p.id = i.product_id
        GROUP BY p.name ORDER BY units DESC LIMIT 5`),
      pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status'),
      pool.query('SELECT id, name, stock FROM products WHERE stock <= low_stock_threshold ORDER BY stock')
    ]);
    const t = totals.rows[0];
    res.json({
      today: +t.today, month: +t.month, ordersToday: +t.orders_today,
      daily: daily.rows.map(d => ({ day: d.day, revenue: +d.revenue })),
      top: top.rows.map(d => ({ name: d.name, units: +d.units, revenue: +d.revenue })),
      status: status.rows.map(d => ({ status: d.status, count: +d.count })),
      lowStock: low.rows
    });
  } catch (e) { next(e); }
});

export default r;
