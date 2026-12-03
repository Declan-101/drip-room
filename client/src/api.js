let csrf = '';
export async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Account server is unavailable. Your device wardrobe is still available.');
  const data = await response.json(); if (data.csrf) csrf = data.csrf;
  if (!response.ok) { const error = new Error(data.error || 'Could not save. Try again.'); error.status = response.status; throw error; }
  return data;
}
