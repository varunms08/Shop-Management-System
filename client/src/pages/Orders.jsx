import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const money = n => `$${Number(n).toFixed(2)}`;
const newLine = () => ({ product_id: '', quantity: 1 });

export default function Orders() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState({ customer_name: '', customer_phone: '' });
  const [lines, setLines] = useState([newLine()]);
  const [error, setError] = useState('');

  const load = () => Promise.all([api.products(), api.orders()])
    .then(([p, o]) => { setProducts(p); setOrders(o); })
    .catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const run = async fn => { try { await fn(); setError(''); await load(); } catch (e) { setError(e.message); } };

  const setLine = (i, k, v) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const total = lines.reduce((s, l) => {
    const p = products.find(p => p.id === +l.product_id);
    return s + (p ? p.price * l.quantity : 0);
  }, 0);

  const submit = e => {
    e.preventDefault();
    const items = lines.filter(l => l.product_id).map(l => ({ product_id: +l.product_id, quantity: +l.quantity }));
    run(async () => {
      await api.addOrder({ ...customer, items });
      setCustomer({ customer_name: '', customer_phone: '' });
      setLines([newLine()]);
    });
  };

  return (
    <section>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="order-form" onSubmit={submit}>
        <div className="row">
          <input placeholder="Customer name" value={customer.customer_name} required
            onChange={e => setCustomer({ ...customer, customer_name: e.target.value })} />
          <input placeholder="Phone (optional)" value={customer.customer_phone}
            onChange={e => setCustomer({ ...customer, customer_phone: e.target.value })} />
        </div>
        {lines.map((l, i) => (
          <div className="row" key={i}>
            <select value={l.product_id} onChange={e => setLine(i, 'product_id', e.target.value)} required>
              <option value="">Choose a product</option>
              {products.map(p => <option key={p.id} value={p.id} disabled={p.stock < 1}>{p.name} ({p.stock} in stock)</option>)}
            </select>
            <input type="number" min="1" value={l.quantity} onChange={e => setLine(i, 'quantity', e.target.value)} />
            {lines.length > 1 && <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</button>}
          </div>
        ))}
        <div className="row">
          <button type="button" onClick={() => setLines([...lines, newLine()])}>Add another item</button>
          <strong>Total {money(total)}</strong>
          <button className="primary">Place order</button>
        </div>
      </form>

      <table>
        <thead><tr><th>#</th><th>Customer</th><th>Items</th><th className="num">Total</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map(o => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.customer_name}<br /><small>{new Date(o.created_at).toLocaleDateString()}{isAdmin && o.staff_name ? ` · ${o.staff_name}` : ''}</small></td>
              <td>{o.items.map(i => `${i.quantity} × ${i.name}`).join(', ')}</td>
              <td className="num">{money(o.total)}</td>
              <td>
                {isAdmin ? (
                  <select value={o.status} disabled={o.status === 'cancelled'}
                    onChange={e => run(() => api.setStatus(o.id, e.target.value))}>
                    {['pending', 'paid', 'completed', 'cancelled'].map(s => <option key={s}>{s}</option>)}
                  </select>
                ) : o.status}
              </td>
            </tr>
          ))}
          {!orders.length && <tr><td colSpan="5" className="empty">No orders yet. Place one above.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
