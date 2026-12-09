import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  if (user) return <Navigate to="/" replace />;

  const submit = async e => {
    e.preventDefault();
    try { await login(f.email, f.password); nav('/'); } catch (err) { setError(err.message); }
  };
  return (
    <form className="login" onSubmit={submit}>
      <h1>Shop Manager</h1>
      <p className="muted">Sign in to manage stock and orders.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <label>Email<input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required autoFocus /></label>
      <label>Password<input type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required /></label>
      <button className="primary">Sign in</button>
    </form>
  );
}
