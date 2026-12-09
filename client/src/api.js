const BASE = import.meta.env.VITE_API_URL || '';
export const getToken = () => localStorage.getItem('token');

async function req(path, opts = {}) {
  const token = getToken();
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/api/auth/login') {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export const api = {
  login: (email, password) => req('/api/auth/login', { method: 'POST', body: { email, password } }),
  me: () => req('/api/auth/me'),
  users: () => req('/api/auth/users'),
  addUser: body => req('/api/auth/users', { method: 'POST', body }),
  deleteUser: id => req(`/api/auth/users/${id}`, { method: 'DELETE' }),
  dashboard: () => req('/api/dashboard'),
  products: () => req('/api/products'),
  addProduct: body => req('/api/products', { method: 'POST', body }),
  updateProduct: (id, body) => req(`/api/products/${id}`, { method: 'PUT', body }),
  deleteProduct: id => req(`/api/products/${id}`, { method: 'DELETE' }),
  orders: () => req('/api/orders'),
  addOrder: body => req('/api/orders', { method: 'POST', body }),
  setStatus: (id, status) => req(`/api/orders/${id}/status`, { method: 'PATCH', body: { status } })
};
