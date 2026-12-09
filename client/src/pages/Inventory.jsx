import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const money = n => `$${Number(n).toFixed(2)}`;
const blank = { name: '', sku: '', category: '', price: '', stock: '', low_stock_threshold: 5 };

export default function Inventory() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const load = () => api.products().then(setProducts).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const run = async fn => { try { await fn(); setError(''); await load(); } catch (e) { setError(e.message); } };

  const save = e => {
    e.preventDefault();
    const body = { ...form, price: +form.price, stock: +form.stock || 0, low_stock_threshold: +form.low_stock_threshold || 5 };
    run(async () => {
      editId ? await api.updateProduct(editId, body) : await api.addProduct(body);
      setForm(blank); setEditId(null);
    });
  };
  const shown = products.filter(p => (p.name + p.sku).toLowerCase().includes(search.toLowerCase()));

  return (
    <section>
      {error && <p className="error" role="alert">{error}</p>}
      {isAdmin && (
        <form className="row" onSubmit={save}>
          <input placeholder="Name" value={form.name} onChange={set('name')} required />
          <input placeholder="SKU" value={form.sku} onChange={set('sku')} required />
          <input placeholder="Category" value={form.category} onChange={set('category')} />
          <input type="number" step="0.01" min="0" placeholder="Price" value={form.price} onChange={set('price')} required />
          <input type="number" min="0" placeholder="Stock" value={form.stock} onChange={set('stock')} />
          <button className="primary">{editId ? 'Save changes' : 'Add product'}</button>
          {editId && <button type="button" onClick={() => { setForm(blank); setEditId(null); }}>Cancel</button>}
        </form>
      )}
      <input className="search" placeholder="Search by name or SKU" value={search} onChange={e => setSearch(e.target.value)} />
      <table>
        <thead><tr><th>Name</th><th>SKU</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th>{isAdmin && <th />}</tr></thead>
        <tbody>
          {shown.map(p => (
            <tr key={p.id}>
              <td>{p.name}</td><td>{p.sku}</td><td>{p.category}</td>
              <td className="num">{money(p.price)}</td>
              <td className={'num' + (p.stock <= p.low_stock_threshold ? ' low' : '')}>{p.stock}</td>
              {isAdmin && (
                <td className="actions">
                  <button onClick={() => { setEditId(p.id); setForm(p); }}>Edit</button>
                  <button onClick={() => confirm(`Delete ${p.name}?`) && run(() => api.deleteProduct(p.id))}>Delete</button>
                </td>
              )}
            </tr>
          ))}
          {!shown.length && <tr><td colSpan="6" className="empty">No products found.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
