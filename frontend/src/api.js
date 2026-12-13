const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function api(path, { body, token, ...options } = {}) {
  const response = await fetch(base + '/api' + path, {
    ...options,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return {};
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || typeof data !== 'object') {
    const error = new Error(data?.message || 'The service is temporarily unavailable. Please try again.');
    error.status = response.status;
    error.fields = data?.errors;
    throw error;
  }
  return data;
}
