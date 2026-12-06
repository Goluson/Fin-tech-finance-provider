// All backend calls live here. URLs are relative (/api/...): in dev Vite proxies them to Express,
// in production Express serves both the API and the React app on the same port.
const TOKEN_KEY = 'pf_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function raw(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form; // FormData: the browser sets the multipart header itself
  else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return res;
}

const json = async (path, opts) => (await raw(path, opts)).json();

export const api = {
  signup: (body) => json('/auth/signup', { method: 'POST', body }),
  login: (body) => json('/auth/login', { method: 'POST', body }),
  me: () => json('/auth/me'),
  listApplications: () => json('/applications'),
  getApplication: (id) => json(`/applications/${id}`),
  updateStatus: (id, body) => json(`/applications/${id}/status`, { method: 'PATCH', body }),
  createPO: (form) => json('/purchase-orders', { method: 'POST', form }),
  // The PDF is private, so fetch it with the auth header and show it from a temporary blob URL.
  documentUrl: async (poId) => URL.createObjectURL(await (await raw(`/purchase-orders/${poId}/document`)).blob()),
};
