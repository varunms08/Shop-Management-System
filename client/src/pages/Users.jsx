import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const blank = { name: '', email: '', password: '', role: 'staff' };

export default function Users() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const load = () => api.users().then(setUsers).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const run = async fn => { try { await fn(); setError(''); await load(); } catch (e) { setError(e.message); } };

  return (
    <section>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="row" onSubmit={e => { e.preventDefault(); run(async () => { await api.addUser(form); setForm(blank); }); }}>
        <input placeholder="Name" value={form.name} onChange={set('name')} required />
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <input type="password" placeholder="Password (6+ characters)" value={form.password} onChange={set('password')} required />
        <select value={form.role} onChange={set('role')}><option value="staff">Staff</option><option value="admin">Admin</option></select>
        <button className="primary">Add team member</button>
      </form>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
              <td className="actions">
                {u.id !== user.id && <button onClick={() => confirm(`Remove ${u.name}?`) && run(() => api.deleteUser(u.id))}>Remove</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
