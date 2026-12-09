import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import auth from './routes/auth.js';
import products from './routes/products.js';
import orders from './routes/orders.js';
import dashboard from './routes/dashboard.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Add it to server/.env');

const app = express();
const origins = (process.env.CLIENT_URL || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/products', products);
app.use('/api/orders', orders);
app.use('/api/dashboard', dashboard);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === '23505') return res.status(409).json({ error: 'That value already exists (duplicate SKU or email).' });
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(process.env.PORT || 5000, () => console.log('API running'));
