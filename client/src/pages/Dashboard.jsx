import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';

const money = n => `$${Number(n).toFixed(2)}`;

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.dashboard().then(setD).catch(e => setError(e.message)); }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!d) return <p className="empty">Loading…</p>;

  return (
    <>
      <section className="stats">
        <div><span>{money(d.today)}</span>Sales today</div>
        <div><span>{d.ordersToday}</span>Orders today</div>
        <div><span>{money(d.month)}</span>Sales this month</div>
        <div><span>{d.lowStock.length}</span>Products running low</div>
      </section>

      <section>
        <h2>Daily sales, last 14 days</h2>
        <div className="chart">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={d.daily}>
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} interval={1} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} tickFormatter={v => `$${v}`} />
              <Tooltip formatter={v => money(v)} cursor={{ fill: 'rgba(127,127,127,.12)' }} />
              <Bar dataKey="revenue" name="Sales" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="two">
        <section>
          <h2>Best sellers, last 30 days</h2>
          <table>
            <thead><tr><th>Product</th><th className="num">Units</th><th className="num">Sales</th></tr></thead>
            <tbody>
              {d.top.map(t => <tr key={t.name}><td>{t.name}</td><td className="num">{t.units}</td><td className="num">{money(t.revenue)}</td></tr>)}
              {!d.top.length && <tr><td colSpan="3" className="empty">No sales yet. Place an order to see best sellers.</td></tr>}
            </tbody>
          </table>
        </section>
        <section>
          <h2>Needs restocking</h2>
          <table>
            <thead><tr><th>Product</th><th className="num">In stock</th></tr></thead>
            <tbody>
              {d.lowStock.map(p => <tr key={p.id}><td>{p.name}</td><td className="num low">{p.stock}</td></tr>)}
              {!d.lowStock.length && <tr><td colSpan="2" className="empty">Everything is well stocked.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
