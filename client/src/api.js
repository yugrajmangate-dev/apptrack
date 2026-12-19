// Small wrapper around fetch: JSON in, JSON out, and server errors turned into ApiError.
export const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

export class ApiError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

async function call(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the API running?');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, data.fields);
  return data;
}

export const api = {
  list: (params) => call(`/applications?${new URLSearchParams(params)}`),
  summary: () => call('/applications/summary'),
  create: (body) => call('/applications', { method: 'POST', body }),
  update: (id, body) => call(`/applications/${id}`, { method: 'PATCH', body }),
  remove: (id) => call(`/applications/${id}`, { method: 'DELETE' }),
};
