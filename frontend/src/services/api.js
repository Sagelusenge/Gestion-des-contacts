const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, { token, method = 'GET', body } = {}) {
  const headers = {
    Accept: 'application/json'
  };

  if (body) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Erreur reseau.');
  }

  return payload;
}

export const api = {
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  changePassword: (token, data) => request('/auth/change-password', { token, method: 'POST', body: data }),
  getMe: (token) => request('/auth/me', { token }),
  updateMe: (token, data) => request('/auth/me', { token, method: 'PATCH', body: data }),
  getGrades: (token) => request('/grades', { token }),
  createGrade: (token, data) => request('/grades', { token, method: 'POST', body: data }),
  updateGrade: (token, id, data) => request(`/grades/${id}`, { token, method: 'PUT', body: data }),
  deleteGrade: (token, id) => request(`/grades/${id}`, { token, method: 'DELETE' }),
  getFonctions: (token) => request('/grades', { token }),
  createFonction: (token, data) => request('/grades', { token, method: 'POST', body: data }),
  updateFonction: (token, id, data) => request(`/grades/${id}`, { token, method: 'PUT', body: data }),
  deleteFonction: (token, id) => request(`/grades/${id}`, { token, method: 'DELETE' }),
  getPastors: (token, params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/pastors?${query.toString()}`, { token });
  },
  searchPastors: (token, params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/pastors/search?${query.toString()}`, { token });
  },
  createPastor: (token, data) => request('/pastors', { token, method: 'POST', body: data }),
  importPastors: (token, rows) => request('/pastors/import', { token, method: 'POST', body: { rows } }),
  updatePastor: (token, id, data) => request(`/pastors/${id}`, { token, method: 'PUT', body: data }),
  deletePastor: (token, id) => request(`/pastors/${id}`, { token, method: 'DELETE' }),
  getWhatsappStatus: (token) => request('/broadcasts/whatsapp/status', { token }),
  restartWhatsappSession: (token) => request('/broadcasts/whatsapp/restart', { token, method: 'POST' }),
  sendWhatsappBroadcast: (token, data) => request('/broadcasts/whatsapp', { token, method: 'POST', body: data }),
  getPostes: (token) => request('/postes', { token }),
  createPoste: (token, data) => request('/postes', { token, method: 'POST', body: data }),
  updatePoste: (token, id, data) => request(`/postes/${id}`, { token, method: 'PUT', body: data }),
  deletePoste: (token, id) => request(`/postes/${id}`, { token, method: 'DELETE' }),
  getUsers: (token) => request('/auth/users', { token }),
  createUser: (token, data) => request('/auth/users', { token, method: 'POST', body: data }),
  updateUser: (token, id, data) => request(`/auth/users/${id}`, { token, method: 'PATCH', body: data }),
  updateUserRole: (token, id, role) => request(`/auth/users/${id}/role`, { token, method: 'PATCH', body: { role } }),
  deleteUser: (token, id) => request(`/auth/users/${id}`, { token, method: 'DELETE' }),
  getAuditLogs: (token, params = {}) => request(`/auth/audit?${new URLSearchParams(params).toString()}`, { token })
};
